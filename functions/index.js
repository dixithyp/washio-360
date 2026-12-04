// Washio 360 – Cloud Functions (optional; they need the Firebase Blaze plan)
//
//   deleteShopAdmin({ shopId }) → deletes a shop owner's login while their shop is being deleted
//                                 (Main Admin only). Without this function deployed, the website
//                                 still deletes the shop and asks the admin to remove the login in
//                                 Firebase Console → Authentication.
//
// Sign-in by email link needs no server code: it's built into Firebase Authentication.
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

initializeApp()

const REGION = 'asia-south1' // Mumbai
// Set ENFORCE_APP_CHECK=true in functions/.env once App Check is set up in the website (see README)
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true'

// Only a signed-in Main Admin may call admin functions
async function requireSuperAdmin(request) {
  const uid = request.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Please sign in again.')
  const me = await getFirestore().collection('users').doc(uid).get()
  if (!me.exists || me.get('role') !== 'super_admin') {
    throw new HttpsError('permission-denied', 'Only the Main Admin can do this.')
  }
  return uid
}

// Deletes the login of a shop's owner. Called by the website while it deletes the shop,
// BEFORE the shop document is removed (this function reads the shop to find the owner).
// Safety: it only deletes an account whose profile says it is the shop_admin of exactly this shop.
export const deleteShopAdmin = onCall({ region: REGION, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  const actorUid = await requireSuperAdmin(request)
  const shopId = String(request.data?.shopId ?? '')
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(shopId)) throw new HttpsError('invalid-argument', 'Invalid shop.')

  const db = getFirestore()
  const shop = await db.collection('shops').doc(shopId).get()
  if (!shop.exists) throw new HttpsError('not-found', 'Shop not found.')
  const adminUid = shop.get('adminUid')
  if (!adminUid || adminUid === actorUid) return { deleted: false }

  const profileRef = db.collection('users').doc(adminUid)
  const profile = await profileRef.get()
  if (!profile.exists || profile.get('role') !== 'shop_admin' || profile.get('shopId') !== shopId) {
    // Not clearly this shop's owner: never delete it
    return { deleted: false }
  }

  try {
    await getAuth().deleteUser(adminUid)
  } catch (err) {
    if (err?.code !== 'auth/user-not-found') throw new HttpsError('internal', 'Could not delete the login.')
  }
  await profileRef.delete()
  return { deleted: true }
})
