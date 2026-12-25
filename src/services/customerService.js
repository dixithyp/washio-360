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
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/db'
import { formatName, normalizeVehicleNumber } from '../utils/helpers'
import { getDateRange } from '../utils/filters'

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

// ---------- One customer (details / edit page) ----------

export async function getCustomer(shopId, customerId) {
  const snap = await getDoc(doc(db, 'shops', shopId, 'customers', customerId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// Shop owner or Main Admin edits a customer (fields checked again by the security rules)
export function updateCustomer(shopId, customerId, { fullName, mobile, vehicleNumber, vehicleType }) {
  return updateDoc(doc(db, 'shops', shopId, 'customers', customerId), {
    fullName: formatName(fullName),
    mobile: mobile.trim(),
    vehicleNumber: normalizeVehicleNumber(vehicleNumber),
    vehicleType,
    updatedAt: serverTimestamp(),
  })
}

export function deleteCustomer(shopId, customerId) {
  return deleteDoc(doc(db, 'shops', shopId, 'customers', customerId))
}

// ---------- Customer list: 50 at a time, filtered and sorted by Firestore ----------
// Only the documents shown are downloaded: the first page is 50 customers, and every
// "View more" downloads the next 50 (never the ones already on screen again).

export const CUSTOMER_PAGE_SIZE = 50

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'customer', label: 'Same customer together' },
]

const END = '' // highest character: "starts with X" = between X and X + END

// What the search box text means:
//   digits only            → mobile number starts with…
//   contains a digit       → vehicle number starts with… (KA19, KA19AB…)
//   letters only           → name starts with… (first letter of each word capitalised)
export function parseSearch(text) {
  const raw = (text || '').trim()
  if (!raw) return null
  if (/^\d+$/.test(raw)) return raw.length >= 3 ? { field: 'mobile', prefix: raw } : null
  const vehicle = normalizeVehicleNumber(raw)
  if (/\d/.test(raw) && vehicle.length >= 2) return { field: 'vehicleNumber', prefix: vehicle }
  const name = formatName(raw) // names are saved the same way, so "ravi" finds "Ravi Kumar"
  return name.length >= 2 ? { field: 'fullName', prefix: name } : null
}

// filters: { search, datePreset, dateFrom, dateTo, area, vehicleType, sort }
// Returns { constraints (filters only), order (orderBy list), empty } — empty = nothing can match.
function buildCustomerQuery(filters) {
  const constraints = []
  const order = []
  if (filters.vehicleType === 'Car' || filters.vehicleType === 'Bike') {
    constraints.push(where('vehicleType', '==', filters.vehicleType))
  }

  const [from, to] = getDateRange(filters.datePreset, filters.dateFrom, filters.dateTo)
  if (from) constraints.push(where('createdAt', '>=', Timestamp.fromDate(from)))
  if (to) constraints.push(where('createdAt', '<', Timestamp.fromDate(to)))

  const search = parseSearch(filters.search)
  // Area = state code, e.g. "KA": vehicle number starts with it
  const area = /^[A-Z]{2}$/.test(filters.area || '') ? filters.area : null

  // Search and area both narrow the vehicle number: keep the more specific one
  let vehiclePrefix = area
  if (search?.field === 'vehicleNumber') {
    if (area && !search.prefix.startsWith(area) && !area.startsWith(search.prefix)) return { empty: true }
    vehiclePrefix = !area || search.prefix.length > area.length ? search.prefix : area
  }
  if (vehiclePrefix) {
    constraints.push(where('vehicleNumber', '>=', vehiclePrefix), where('vehicleNumber', '<', vehiclePrefix + END))
  }
  if (search && search.field !== 'vehicleNumber') {
    constraints.push(where(search.field, '>=', search.prefix), where(search.field, '<', search.prefix + END))
  }

  if (search) {
    // While searching, results are listed in the order of the searched field
    order.push(orderBy(search.field, 'asc'), orderBy('createdAt', 'desc'))
  } else if (filters.sort === 'oldest') {
    order.push(orderBy('createdAt', 'asc'))
  } else if (filters.sort === 'name') {
    order.push(orderBy('fullName', 'asc'), orderBy('createdAt', 'desc'))
  } else if (filters.sort === 'customer') {
    // Visits of the same mobile number appear one after another, newest visit first
    order.push(orderBy('mobile', 'asc'), orderBy('createdAt', 'desc'))
  } else {
    order.push(orderBy('createdAt', 'desc'))
  }
  return { constraints, order, empty: false }
}

// One page of customers. cursor = the `cursor` returned by the previous page (null for the first).
// Returns { customers, cursor, hasMore }
export async function fetchCustomerPage(shopId, filters, cursor = null, pageSize = CUSTOMER_PAGE_SIZE) {
  const built = buildCustomerQuery(filters)
  if (built.empty) return { customers: [], cursor: null, hasMore: false }
  const parts = [...built.constraints, ...built.order]
  if (cursor) parts.push(startAfter(cursor))
  // One extra document tells us whether there is a next page
  parts.push(limit(pageSize + 1))
  const snap = await getDocs(query(customersOf(shopId), ...parts))
  const docs = snap.docs.slice(0, pageSize)
  return {
    customers: docs.map((d) => ({ id: d.id, ...d.data() })),
    cursor: docs.length ? docs[docs.length - 1] : cursor,
    hasMore: snap.docs.length > pageSize,
  }
}

// EVERY customer matching the filters (for the CSV export), downloaded 500 at a time.
// Costs one read per customer exported.
export async function fetchAllCustomerMatches(shopId, filters) {
  const all = []
  let cursor = null
  for (;;) {
    const page = await fetchCustomerPage(shopId, filters, cursor, 500)
    all.push(...page.customers)
    if (!page.hasMore) return all
    cursor = page.cursor
  }
}

// How many customers match the filters — counted on the server, no documents downloaded
export async function countCustomerMatches(shopId, filters) {
  const built = buildCustomerQuery(filters)
  if (built.empty) return 0
  const snap = await getCountFromServer(query(customersOf(shopId), ...built.constraints))
  return snap.data().count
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

// Totals counted on the server: { total, cars, bikes }, plus `today` only when withToday is true
// (one more count query; the shop dashboard reads today's number from its chart instead).
// Every customer is a Car or a Bike (enforced by the security rules), so bikes = total - cars
// and needs no count query (= Firestore reads) of its own.
export async function getCustomerStats(shopId, { withToday = false } = {}) {
  const ref = customersOf(shopId)
  const [totalSnap, carsSnap, todaySnap] = await Promise.all([
    getCountFromServer(ref),
    getCountFromServer(query(ref, where('vehicleType', '==', 'Car'))),
    withToday ? getCountFromServer(query(ref, where('createdAt', '>=', Timestamp.fromDate(startOfToday())))) : null,
  ])
  const total = totalSnap.data().count
  const cars = carsSnap.data().count
  return { total, cars, bikes: Math.max(0, total - cars), ...(todaySnap && { today: todaySnap.data().count }) }
}

// New customers per day for the last `days` days (oldest first, today last).
// Each day is counted on the server, so no customer documents are downloaded.
// Returns [{ date: Date (local midnight), count }]
export async function getDailyCounts(shopId, days = 7) {
  const ref = customersOf(shopId)
  const first = startOfToday()
  first.setDate(first.getDate() - (days - 1))
  const ranges = Array.from({ length: days }, (_, i) => {
    const from = new Date(first)
    from.setDate(first.getDate() + i)
    const to = new Date(from)
    to.setDate(from.getDate() + 1)
    return { from, to }
  })
  const snaps = await Promise.all(
    ranges.map(({ from, to }) =>
      getCountFromServer(
        query(ref, where('createdAt', '>=', Timestamp.fromDate(from)), where('createdAt', '<', Timestamp.fromDate(to))),
      ),
    ),
  )
  return ranges.map(({ from }, i) => ({ date: from, count: snaps[i].data().count }))
}

// All customers registered on/after `since` (a Date), newest first. since = null → all of them.
export async function fetchCustomersSince(shopId, since) {
  const ref = customersOf(shopId)
  const q = since
    ? query(ref, where('createdAt', '>=', Timestamp.fromDate(since)), orderBy('createdAt', 'desc'))
    : query(ref, orderBy('createdAt', 'desc'))
  return toCustomers(await getDocs(q))
}
