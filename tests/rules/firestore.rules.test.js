// Firestore security rules tests — run against the local Firestore emulator:
//   npm run test:rules        (needs Java 11+ and the Firebase CLI; see README section 10)
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'

let env

const validCustomer = () => ({
  fullName: 'Asha Rao',
  mobile: '9876543210',
  vehicleNumber: 'KA19AB1234',
  vehicleType: 'Car',
  createdAt: serverTimestamp(),
})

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
    await assertSucceeds(addDoc(collection(anon(), 'shops/shopA/customers'), validCustomer()))
  })
  it('rejects bad data, extra fields and paused shops', async () => {
    await assertFails(addDoc(collection(anon(), 'shops/shopA/customers'), { ...validCustomer(), mobile: '123' }))
    await assertFails(addDoc(collection(anon(), 'shops/shopA/customers'), { ...validCustomer(), isAdmin: true }))
    await assertFails(addDoc(collection(anon(), 'shops/shopA/customers'), { ...validCustomer(), vehicleNumber: 'KA19' }))
    await assertFails(addDoc(collection(anon(), 'shops/closed/customers'), validCustomer()))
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
  it('may fix a vehicle number but not delete customers', async () => {
    await assertSucceeds(updateDoc(doc(as('ownerA'), 'shops/shopA/customers/c1'), { vehicleNumber: 'KA19AB9999' }))
    await assertFails(updateDoc(doc(as('ownerA'), 'shops/shopA/customers/c1'), { fullName: 'Changed' }))
    await assertFails(deleteDoc(doc(as('ownerA'), 'shops/shopA/customers/c1')))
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
