// All Firestore / Auth operations for shops (used by the Super Admin portal).
import { initializeApp, getApps } from 'firebase/app'
import {
  initializeAuth,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  signOut,
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  onSnapshot,
  orderBy,
  updateDoc,
  query,
  limit,
  serverTimestamp,
  writeBatch,
  where,
  Timestamp,
} from 'firebase/firestore'
import { firebaseConfig } from '../firebase/config'
import { db } from '../firebase/db'
import { logAction } from './auditService'

// A second Firebase "app" used only to create shop admin accounts.
// Creating a user with the normal app would log the Super Admin out,
// so we create it here instead and keep the Super Admin signed in.
let secondaryAuth = null
function getSecondaryAuth() {
  if (!secondaryAuth) {
    const app = getApps().find((a) => a.name === 'secondary') || initializeApp(firebaseConfig, 'secondary')
    secondaryAuth = initializeAuth(app, { persistence: inMemoryPersistence })
  }
  return secondaryAuth
}

// Listen to all shops in real time. Returns a function that stops listening.
export function listenToShops(onData, onError) {
  const q = query(collection(db, 'shops'), orderBy('createdAt', 'desc'))
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  )
}

export function listenToShop(shopId, onData, onError) {
  return onSnapshot(
    doc(db, 'shops', shopId),
    (snap) => onData(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError,
  )
}

export async function getShop(shopId) {
  const snap = await getDoc(doc(db, 'shops', shopId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function countCustomers(shopId) {
  const snap = await getCountFromServer(collection(db, 'shops', shopId, 'customers'))
  return snap.data().count
}

// Customers who registered at a shop on or after `since` (a Date). Counted on the server.
export async function countCustomersSince(shopId, since) {
  const q = query(collection(db, 'shops', shopId, 'customers'), where('createdAt', '>=', Timestamp.fromDate(since)))
  const snap = await getCountFromServer(q)
  return snap.data().count
}

// Creates: 1) the shop admin login, 2) shop doc, 3) public shop doc, 4) admin profile.
// If saving 2–4 fails, the login from step 1 is deleted again, so no "orphan" login is left behind.
export async function createShop({ name, ownerName, phone, address, adminEmail, adminPassword }) {
  const shopRef = doc(collection(db, 'shops')) // Firestore makes a unique shop ID
  const shopId = shopRef.id
  const email = adminEmail.trim().toLowerCase()

  // 1. Create the shop admin's login (Firebase Authentication)
  const auth2 = getSecondaryAuth()
  const cred = await createUserWithEmailAndPassword(auth2, email, adminPassword)
  const adminUid = cred.user.uid

  // 2-4. Save everything in one go (all succeed or all fail)
  const batch = writeBatch(db)
  batch.set(shopRef, {
    name: name.trim(),
    ownerName: ownerName.trim(),
    phone: phone.trim(),
    address: address.trim(),
    adminEmail: email,
    adminUid,
    active: true,
    createdAt: serverTimestamp(),
  })
  batch.set(doc(db, 'publicShops', shopId), { name: name.trim(), active: true })
  batch.set(doc(db, 'users', adminUid), {
    role: 'shop_admin',
    shopId,
    email,
    name: ownerName.trim(),
    createdAt: serverTimestamp(),
  })
  try {
    await batch.commit()
  } catch (err) {
    // Roll back: remove the login we just created (still signed in to it on the hidden connection)
    try {
      await deleteUser(cred.user)
    } catch {
      /* if even this fails, the login stays; the error below still tells the admin it failed */
    }
    await signOut(auth2).catch(() => {})
    throw err
  }
  await signOut(auth2)
  await logAction({
    action: 'shop.create',
    targetType: 'shop',
    targetId: shopId,
    targetName: name.trim(),
    details: `Shop admin login created for ${email}`,
  })
  return shopId
}

export async function updateShop(shopId, { name, ownerName, phone, address, active }) {
  const batch = writeBatch(db)
  batch.update(doc(db, 'shops', shopId), {
    name: name.trim(),
    ownerName: ownerName.trim(),
    phone: phone.trim(),
    address: address.trim(),
    active,
    updatedAt: serverTimestamp(),
  })
  batch.update(doc(db, 'publicShops', shopId), { name: name.trim(), active })
  await batch.commit()
  await logAction({
    action: 'shop.update',
    targetType: 'shop',
    targetId: shopId,
    targetName: name.trim(),
    details: active ? 'Details saved · shop active' : 'Details saved · shop inactive (QR paused)',
  })
}

// Deletes the shop, all its customers, the shop admin's access and (when the Cloud Function is
// deployed) the shop admin's login. Returns { loginDeleted }.
//
// Order matters, so a failure part-way never leaves a broken shop:
//   1. pause the shop (QR stops accepting customers)  2. delete customers
//   3. delete the owner's login via a secured Cloud Function (reads the shop doc, so before step 4)
//   4. delete the shop documents
// If anything fails, the shop still exists (paused) and the admin can simply delete it again.
export async function deleteShop(shop) {
  // 1. Pause
  const pause = writeBatch(db)
  pause.update(doc(db, 'shops', shop.id), { active: false })
  pause.set(doc(db, 'publicShops', shop.id), { active: false }, { merge: true }) // works even if a previous attempt removed it
  await pause.commit()

  // 2. Customers, then their mobile-number history records
  for (const sub of ['customers', 'phones']) {
    const ref = collection(db, 'shops', shop.id, sub)
    // Firestore allows max 500 writes per batch, so delete in chunks
    while (true) {
      const snap = await getDocs(query(ref, limit(400)))
      if (snap.empty) break
      const batch = writeBatch(db)
      snap.docs.forEach((d) => batch.delete(d.ref))
      await batch.commit()
    }
  }
  // 3. Owner's login (best effort: if functions aren't deployed, the admin removes it by hand)
  let loginDeleted = false
  try {
    const { deleteShopAdmin } = await import('../firebase/functions')
    const { data } = await deleteShopAdmin({ shopId: shop.id })
    loginDeleted = Boolean(data?.deleted)
  } catch {
    /* functions not deployed or failed: leave loginDeleted = false */
  }

  // 4. Shop documents (and the owner's profile, if the function didn't already remove it)
  const batch = writeBatch(db)
  batch.delete(doc(db, 'shops', shop.id))
  batch.delete(doc(db, 'publicShops', shop.id))
  if (shop.adminUid) batch.delete(doc(db, 'users', shop.adminUid))
  await batch.commit()
  await logAction({
    action: 'shop.delete',
    targetType: 'shop',
    targetId: shop.id,
    targetName: shop.name,
    details: loginDeleted
      ? `Shop, its customers and ${shop.adminEmail || 'the shop admin'}'s login removed`
      : `Shop and its customers removed; ${shop.adminEmail || 'the shop admin'}'s login must be deleted in Firebase Console`,
  })
  return { loginDeleted }
}

// Shop owner edits their own details (only these two fields; enforced by the security rules)
export async function updateOwnShopDetails(shopId, { ownerName, address }) {
  await updateDoc(doc(db, 'shops', shopId), {
    ownerName: ownerName.trim().replace(/\s+/g, ' '),
    address: address.trim(),
    updatedAt: serverTimestamp(),
  })
}
