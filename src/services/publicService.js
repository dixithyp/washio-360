// Firestore operations for the public QR registration page (no login).
// Uses Firestore Lite so the page stays small and fast on phones.
//
// Returning customers: shops/{shopId}/phones/{mobile} remembers, per mobile number,
//   { visits, vehicles: [{ n: 'KA19AB1234', t: 'Car' }, …newest first], lastCustomerId, lastVisitAt }
// It holds no names. The QR page reads it to fill in the vehicle number, and every new
// registration updates it in the same write, which also gives each visit its number.
import { collection, doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore/lite'
import { liteDb } from '../firebase/lite'
import { normalizeVehicleNumber } from '../utils/helpers'

const MAX_VEHICLES = 10

// Only returns { name, active } of one shop
export async function getPublicShop(shopId) {
  const snap = await getDoc(doc(liteDb, 'publicShops', shopId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// Previous visits of a mobile number at this shop: { visits, vehicles: [{ n, t }] } or null
export async function getPhoneHistory(shopId, mobile) {
  if (!/^[0-9]{10}$/.test(mobile)) return null
  const snap = await getDoc(doc(liteDb, 'shops', shopId, 'phones', mobile))
  if (!snap.exists()) return null
  const d = snap.data()
  return { visits: d.visits || 0, vehicles: Array.isArray(d.vehicles) ? d.vehicles : [] }
}

// Saves a customer under shops/{shopId}/customers and updates the mobile number's history,
// both in one write. Returns { visitNumber }.
export async function registerCustomer(shopId, { fullName, mobile, vehicleNumber, vehicleType }) {
  const cleanMobile = mobile.trim()
  const number = normalizeVehicleNumber(vehicleNumber)
  const phoneRef = doc(liteDb, 'shops', shopId, 'phones', cleanMobile)

  // If two people register with the same mobile at the same moment, one write is refused
  // (its visit number is taken); read the history again and retry.
  for (let attempt = 0; ; attempt++) {
    const prevSnap = await getDoc(phoneRef)
    const prev = prevSnap.exists() ? prevSnap.data() : null
    const visitNumber = (prev?.visits || 0) + 1
    const vehicles = [
      { n: number, t: vehicleType },
      ...(Array.isArray(prev?.vehicles) ? prev.vehicles : []).filter((v) => v && v.n !== number),
    ].slice(0, MAX_VEHICLES)

    const customerRef = doc(collection(liteDb, 'shops', shopId, 'customers'))
    const batch = writeBatch(liteDb)
    batch.set(customerRef, {
      fullName: fullName.trim().replace(/\s+/g, ' '),
      mobile: cleanMobile,
      vehicleNumber: number,
      vehicleType,
      visitNumber,
      createdAt: serverTimestamp(),
    })
    batch.set(phoneRef, {
      visits: visitNumber,
      vehicles,
      lastCustomerId: customerRef.id,
      lastVisitAt: serverTimestamp(),
    })
    try {
      await batch.commit()
      return { visitNumber }
    } catch (err) {
      if (attempt >= 2 || err?.code !== 'permission-denied') throw err
    }
  }
}
