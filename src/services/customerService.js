// Firestore operations for customers used by the dashboards.
// The public QR page uses publicService.js instead (smaller Firestore Lite).
//
// Scalability: lists never download a whole shop at once.
//   • listenToCustomers  – live list of the NEWEST `max` customers (grows with "Load older")
//   • getCustomerStats   – totals counted on the server (no customer documents downloaded)
//   • fetchCustomersSince – only the customers inside an analytics date range
import {
  Timestamp,
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/db'
import { normalizeVehicleNumber } from '../utils/helpers'

function customersOf(shopId) {
  return collection(db, 'shops', shopId, 'customers')
}

function toCustomers(snap) {
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export function updateCustomerVehicleNumber(shopId, customerId, vehicleNumber) {
  return updateDoc(doc(db, 'shops', shopId, 'customers', customerId), {
    vehicleNumber: normalizeVehicleNumber(vehicleNumber),
  })
}

// Live list of a shop's newest customers (newest first). New QR registrations appear instantly.
// onData(customers, { hasMore }) — hasMore is true when older customers exist beyond `max`.
// Returns a function that stops listening.
export function listenToCustomers(shopId, onData, onError, max = 200) {
  // Ask for one extra document only to learn whether more exist
  const q = query(customersOf(shopId), orderBy('createdAt', 'desc'), limit(max + 1))
  return onSnapshot(
    q,
    (snap) => {
      const all = toCustomers(snap)
      onData(all.slice(0, max), { hasMore: all.length > max })
    },
    onError,
  )
}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

// Totals counted on the server: { total, today, cars, bikes }
export async function getCustomerStats(shopId) {
  const ref = customersOf(shopId)
  const [total, today, cars, bikes] = await Promise.all([
    getCountFromServer(ref),
    getCountFromServer(query(ref, where('createdAt', '>=', Timestamp.fromDate(startOfToday())))),
    getCountFromServer(query(ref, where('vehicleType', '==', 'Car'))),
    getCountFromServer(query(ref, where('vehicleType', '==', 'Bike'))),
  ])
  return {
    total: total.data().count,
    today: today.data().count,
    cars: cars.data().count,
    bikes: bikes.data().count,
  }
}

// All customers registered on/after `since` (a Date), newest first. since = null → all of them.
export async function fetchCustomersSince(shopId, since) {
  const ref = customersOf(shopId)
  const q = since
    ? query(ref, where('createdAt', '>=', Timestamp.fromDate(since)), orderBy('createdAt', 'desc'))
    : query(ref, orderBy('createdAt', 'desc'))
  return toCustomers(await getDocs(q))
}
