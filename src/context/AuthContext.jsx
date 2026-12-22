// Keeps track of who is logged in and what their role is.
// Role comes from Firestore: users/{uid} -> { role: 'super_admin' | 'shop_admin', shopId }
// There is ONE login page for everyone; after signing in, the role decides where the user goes.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  getAdditionalUserInfo,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/db'
import { auth } from '../firebase/auth'

const AuthContext = createContext(null)

// Where each role lands after signing in
// eslint-disable-next-line react-refresh/only-export-components
export const HOME_FOR_ROLE = { super_admin: '/admin', shop_admin: '/shop' }

// ---- Main Admin: stay logged in only until the browser is closed ----
// A "session cookie" (no expiry date) is shared by all tabs and deleted by the browser when it closes.
// If a Main Admin login is found but no such cookie, the browser was closed: sign out.
// (Shop owners stay logged in, as before.)
const ADMIN_SESSION_COOKIE = 'washio_admin_session'

function hasAdminSession() {
  return document.cookie.split('; ').includes(`${ADMIN_SESSION_COOKIE}=1`)
}

function startAdminSession() {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${ADMIN_SESSION_COOKIE}=1; path=/; SameSite=Strict${secure}`
}

function endAdminSession() {
  document.cookie = `${ADMIN_SESSION_COOKIE}=; path=/; max-age=0; SameSite=Strict`
}

// Returns { profile, error }. `error` is set when the profile couldn't be loaded
// (e.g. no internet) — different from "this account has no profile" (profile: null, error: null).
async function loadProfile(uid) {
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    return { profile: snap.exists() ? snap.data() : null, error: null }
  } catch (error) {
    return { profile: null, error }
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setProfileError(null)
        setLoading(false)
        return
      }
      setLoading(true)
      const { profile: p, error } = await loadProfile(firebaseUser.uid)
      // Main Admin: a login saved from a previous browser session must sign in again
      if (p?.role === 'super_admin' && !hasAdminSession()) {
        await signOut(auth)
        return // onAuthStateChanged runs again with no user
      }
      setUser(firebaseUser)
      setProfile(p)
      setProfileError(error)
      setLoading(false)
    })
  }, [])

  // Try loading the profile again (after a network error)
  const retryProfile = useCallback(async () => {
    const current = auth.currentUser
    if (!current) return
    setLoading(true)
    const { profile: p, error } = await loadProfile(current.uid)
    setProfile(p)
    setProfileError(error)
    setLoading(false)
  }, [])

  // Checks that a just-signed-in account belongs to a Main Admin or a shop owner.
  // Returns the profile; the login page sends the user to HOME_FOR_ROLE[profile.role].
  async function finishLogin(cred) {
    const { profile: p, error } = await loadProfile(cred.user.uid)
    if (error) {
      await signOut(auth)
      throw new Error("We couldn't check your account. Please check your internet connection and try again.")
    }
    if (!p || !HOME_FOR_ROLE[p.role]) {
      // A Google account nobody registered: remove the empty login Firebase just created for it
      if (getAdditionalUserInfo(cred)?.isNewUser) {
        await cred.user.delete().catch(() => {})
      }
      await signOut(auth)
      throw new Error(
        'This account is not registered with Washio 360. Ask your Washio 360 admin to add your email to a shop.',
      )
    }
    setUser(cred.user)
    setProfile(p)
    setProfileError(null)
    setLoading(false)
    return p
  }

  // Option 1: email + password
  async function login(email, password) {
    startAdminSession() // set before signing in, so a Main Admin's session check lets this login through
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    return finishLogin(cred)
  }

  // Option 2: Google account (opens Google's sign-in window).
  // Works for a Google account whose email matches an admin's or shop owner's login email.
  async function loginWithGoogle() {
    startAdminSession()
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' }) // always let them pick the account
    const cred = await signInWithPopup(auth, provider, browserPopupRedirectResolver)
    return finishLogin(cred)
  }

  const logout = useCallback(() => {
    endAdminSession()
    return signOut(auth)
  }, [])

  // Sends a "reset your password" email (Firebase sends it and hosts the reset page).
  const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim())

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        profileError,
        retryProfile,
        loading,
        login,
        loginWithGoogle,
        logout,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
