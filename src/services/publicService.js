// Firestore operations for the public QR registration page (no login).
// Uses Firestore Lite so the page stays small and fast on phones.
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore/lite'
import { liteDb } from '../firebase/lite'
import { normalizeVehicleNumber } from '../utils/helpers'

// Only returns { name, active } of one shop
export async function getPublicShop(shopId) {
  const snap = await getDoc(doc(liteDb, 'publicShops', shopId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// Saves a customer under shops/{shopId}/customers
export function registerCustomer(shopId, { fullName, mobile, vehicleNumber, vehicleType }) {
  return addDoc(collection(liteDb, 'shops', shopId, 'customers'), {
    fullName: fullName.trim().replace(/\s+/g, ' '),
    mobile: mobile.trim(),
    vehicleNumber: normalizeVehicleNumber(vehicleNumber),
    vehicleType,
    createdAt: serverTimestamp(),
  })
}
