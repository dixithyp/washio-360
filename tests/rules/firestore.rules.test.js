// Firestore security rules tests — run against the local Firestore emulator:
//   npm run test:rules        (needs Java 11+ and the Firebase CLI; see README section 10)
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'

let env

const validCustomer = () => ({
  fullName: 'Asha Rao',
  mobile: '9876543210',
  vehicleNumber: 'KA19AB1234',
  vehicleType: 'Car',
  visitNumber: 1,
  createdAt: serverTimestamp(),
})

// A QR registration: the customer + their mobile number's history record, in one write
function register(db, shopId, { visits = 1, vehicles, customer = {}, phone = {}, skipPhone = false, skipCustomer = false } = {}) {
  const c = { ...validCustomer(), visitNumber: visits, ...customer }
  const cRef = doc(collection(db, `shops/${shopId}/customers`))
  const pRef = doc(db, `shops/${shopId}/phones/${c.mobile}`)
  const batch = writeBatch(db)
  if (!skipCustomer) batch.set(cRef, c)
  if (!skipPhone) {
    batch.set(pRef, {
      visits,
      vehicles: vehicles || [{ n: c.vehicleNumber, t: c.vehicleType }],
      lastCustomerId: cRef.id,
      lastVisitAt: serverTimestamp(),
      ...phone,
    })
  }
  return batch.commit()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-washio360',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

afterAll(async () => env?.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  // Seed data with rules turned off
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'users/admin'), { role: 'super_admin' })
    await setDoc(doc(db, 'users/ownerA'), { role: 'shop_admin', shopId: 'shopA' })
    await setDoc(doc(db, 'users/ownerB'), { role: 'shop_admin', shopId: 'shopB' })
    for (const id of ['shopA', 'shopB']) {
      await setDoc(doc(db, `shops/${id}`), { name: id, ownerName: 'Owner', address: 'Street 1', phone: '9999999999', active: true })
      await setDoc(doc(db, `publicShops/${id}`), { name: id, active: true })
      await setDoc(doc(db, `shops/${id}/customers/c1`), { ...validCustomer(), createdAt: new Date() })
    }
    await setDoc(doc(db, 'publicShops/closed'), { name: 'Closed', active: false })
    await setDoc(doc(db, 'loginCodes/x'), { codeHash: 'secret' })
  })
})

const anon = () => env.unauthenticatedContext().firestore()
const as = (uid) => env.authenticatedContext(uid).firestore()

describe('public QR registration', () => {
  it('anyone can register a valid customer at an active shop', async () => {
    await assertSucceeds(register(anon(), 'shopA'))
  })
  it('rejects bad data, extra fields and paused shops', async () => {
    await assertFails(register(anon(), 'shopA', { customer: { mobile: '123' } }))
    await assertFails(register(anon(), 'shopA', { customer: { isAdmin: true } }))
    await assertFails(register(anon(), 'shopA', { customer: { vehicleNumber: 'KA19' } }))
    await assertFails(register(anon(), 'closed'))
  })
  it('a customer must be saved together with the mobile number history', async () => {
    await assertFails(register(anon(), 'shopA', { skipPhone: true }))
    await assertFails(addDoc(collection(anon(), 'shops/shopA/customers'), validCustomer()))
  })
  it('visit numbers count up one at a time and cannot be faked', async () => {
    await assertSucceeds(register(anon(), 'shopA', { visits: 1 }))
    await assertFails(register(anon(), 'shopA', { visits: 1 })) // number 1 already used
    await assertFails(register(anon(), 'shopA', { visits: 5 })) // skipping ahead
    await assertSucceeds(
      register(anon(), 'shopA', {
        visits: 2,
        customer: { vehicleNumber: 'KA05MN2222', vehicleType: 'Bike' },
        vehicles: [{ n: 'KA05MN2222', t: 'Bike' }, { n: 'KA19AB1234', t: 'Car' }],
      }),
    )
    // The first vehicle in the history must be the one just registered
    await assertFails(register(anon(), 'shopA', { visits: 3, vehicles: [{ n: 'KA01ZZ0001', t: 'Car' }] }))
  })
  it('the history record cannot be changed without a new registration', async () => {
    await assertSucceeds(register(anon(), 'shopA'))
    await assertFails(register(anon(), 'shopA', { visits: 2, skipCustomer: true }))
    // Pointing at an existing customer instead of a new one
    await assertFails(
      setDoc(doc(anon(), 'shops/shopA/phones/9876543210'), {
        visits: 2,
        vehicles: [{ n: 'KA19AB1234', t: 'Car' }],
        lastCustomerId: 'c1',
        lastVisitAt: serverTimestamp(),
      }),
    )
  })
  it('the QR page can read one number’s history, but never list them', async () => {
    await assertSucceeds(register(anon(), 'shopA'))
    await assertSucceeds(getDoc(doc(anon(), 'shops/shopA/phones/9876543210')))
    await assertFails(getDocs(collection(anon(), 'shops/shopA/phones')))
    await assertFails(getDoc(doc(anon(), 'shops/closed/phones/9876543210')))
  })
  it('the public can read one shop name, but nothing private', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'publicShops/shopA')))
    await assertFails(getDocs(collection(anon(), 'publicShops')))
    await assertFails(getDoc(doc(anon(), 'shops/shopA')))
    await assertFails(getDocs(collection(anon(), 'shops/shopA/customers')))
  })
})

describe('shop owners', () => {
  it('see only their own shop and customers', async () => {
    await assertSucceeds(getDoc(doc(as('ownerA'), 'shops/shopA')))
    await assertSucceeds(getDocs(collection(as('ownerA'), 'shops/shopA/customers')))
    await assertFails(getDoc(doc(as('ownerA'), 'shops/shopB')))
    await assertFails(getDocs(collection(as('ownerA'), 'shops/shopB/customers')))
  })
  it('may edit only their name and address', async () => {
    await assertSucceeds(updateDoc(doc(as('ownerA'), 'shops/shopA'), { ownerName: 'New Name', address: 'New Street 5', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('ownerA'), 'shops/shopA'), { name: 'Renamed', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('ownerA'), 'shops/shopA'), { active: false, updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('ownerA'), 'shops/shopB'), { ownerName: 'Hacker', address: 'Somewhere 1', updatedAt: serverTimestamp() }))
  })
  it('may edit and delete their own customers, but not visit numbers or dates', async () => {
    const c1 = 'shops/shopA/customers/c1'
    await assertSucceeds(updateDoc(doc(as('ownerA'), c1), { vehicleNumber: 'KA19AB9999' }))
    await assertSucceeds(
      updateDoc(doc(as('ownerA'), c1), { fullName: 'Asha R', mobile: '9000000001', vehicleNumber: 'KA19AB1111', vehicleType: 'Bike', updatedAt: serverTimestamp() }),
    )
    await assertFails(updateDoc(doc(as('ownerA'), c1), { mobile: '12' }))
    await assertFails(updateDoc(doc(as('ownerA'), c1), { visitNumber: 9 }))
    await assertFails(updateDoc(doc(as('ownerA'), c1), { createdAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('ownerA'), 'shops/shopB/customers/c1'), { fullName: 'Hacker' }))
    await assertFails(deleteDoc(doc(as('ownerA'), 'shops/shopB/customers/c1')))
    await assertSucceeds(deleteDoc(doc(as('ownerA'), c1)))
  })
  it('can read their own shop’s mobile number histories only', async () => {
    await assertSucceeds(register(anon(), 'shopB'))
    await assertSucceeds(getDocs(collection(as('ownerA'), 'shops/shopA/phones')))
    await assertFails(getDocs(collection(as('ownerA'), 'shops/shopB/phones')))
  })
  it('cannot make themselves admin or touch the audit log', async () => {
    await assertFails(updateDoc(doc(as('ownerA'), 'users/ownerA'), { role: 'super_admin' }))
    await assertFails(getDocs(collection(as('ownerA'), 'auditLogs')))
    await assertFails(addDoc(collection(as('ownerA'), 'auditLogs'), { action: 'x', details: '', actorUid: 'ownerA', createdAt: serverTimestamp() }))
  })
})

describe('Main Admin', () => {
  it('reads and manages every shop', async () => {
    await assertSucceeds(getDocs(collection(as('admin'), 'shops')))
    await assertSucceeds(getDocs(collection(as('admin'), 'shops/shopB/customers')))
    await assertSucceeds(updateDoc(doc(as('admin'), 'shops/shopB'), { name: 'Renamed', active: false }))
    await assertSucceeds(deleteDoc(doc(as('admin'), 'shops/shopB/customers/c1')))
  })
  it('nobody, not even the Main Admin, can add customers with a past date', async () => {
    const past = { ...validCustomer(), visitNumber: 2, createdAt: new Date(Date.now() - 86400000) }
    await assertFails(setDoc(doc(as('admin'), 'shops/shopA/customers/t1'), past))
    const record = { visits: 2, vehicles: [{ n: 'KA19AB1234', t: 'Car' }], lastCustomerId: 'c1', lastVisitAt: new Date(Date.now() - 86400000) }
    await assertFails(setDoc(doc(as('admin'), 'shops/shopA/phones/9876543210'), record))
  })
  it('writes audit entries only in its own name, and they can never change', async () => {
    const entry = { action: 'shop.update', targetType: 'shop', targetId: 'shopA', targetName: 'A', details: 'x', actorUid: 'admin', actorEmail: 'a@b.c', createdAt: serverTimestamp() }
    const ref = await assertSucceeds(addDoc(collection(as('admin'), 'auditLogs'), entry))
    await assertFails(addDoc(collection(as('admin'), 'auditLogs'), { ...entry, actorUid: 'someoneElse' }))
    await assertFails(updateDoc(ref, { details: 'edited' }))
    await assertFails(deleteDoc(ref))
  })
})

describe('server-only data', () => {
  it('login codes can never be read or written from the website', async () => {
    await assertFails(getDoc(doc(as('admin'), 'loginCodes/x')))
    await assertFails(setDoc(doc(anon(), 'loginCodes/y'), { codeHash: 'x' }))
  })
})
