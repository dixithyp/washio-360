// Keeps track of who is logged in and what their role is.
// Role comes from Firestore: users/{uid} -> { role: 'super_admin' | 'shop_admin', shopId }
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/db'
import { auth } from '../firebase/auth'
import { isAdminSite } from '../utils/site'

const AuthContext = createContext(null)
const LINK_EMAIL_KEY = 'washio-login-link-email'

// ---- Main Admin: stay logged in only until the browser is closed ----
// A "session cookie" (no expiry date) is shared by all tabs and deleted by the browser when it closes.
// If the admin site finds a saved login but no such cookie, the browser was closed: sign out.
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
      // Main Admin site: a login saved from a previous browser session must sign in again
      if (isAdminSite && !hasAdminSession()) {
        await signOut(auth)
        return // onAuthStateChanged runs again with no user
      }
      setLoading(true)
      const { profile: p, error } = await loadProfile(firebaseUser.uid)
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

  // Makes sure a just-signed-in account has the expected role for this portal.
  async function finishLogin(cred, expectedRole) {
    const { profile: p, error } = await loadProfile(cred.user.uid)
    if (error) {
      await signOut(auth)
      throw new Error("We couldn't check your account. Please check your internet connection and try again.")
    }
    if (!p || p.role !== expectedRole) {
      await signOut(auth)
      const err = new Error(
        expectedRole === 'super_admin'
          ? 'This account is not a Main Admin account.'
          : 'This account is not linked to any washing shop.',
      )
      throw err
    }
    setUser(cred.user)
    setProfile(p)
    setProfileError(null)
    setLoading(false)
    return p
  }

  // Option 1: email + password
  async function login(email, password, expectedRole) {
    if (isAdminSite) startAdminSession() // set before signing in, so the session check lets this login through
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    return finishLogin(cred, expectedRole)
  }

  // Option 2: email sign-in link (free, built into Firebase) — step 1, email the link.
  // The link opens this same login page, which then finishes the sign-in (step 2).
  async function sendLoginLink(email) {
    const clean = email.trim().toLowerCase()
    await sendSignInLinkToEmail(auth, clean, {
      url: `${window.location.origin}${window.location.pathname}`,
      handleCodeInApp: true,
    })
    // Remember the email on this device, so the user doesn't have to type it again
    try {
      localStorage.setItem(LINK_EMAIL_KEY, clean)
    } catch {
      /* storage blocked: they'll be asked to confirm the email */
    }
  }

  // True when the current page address is a sign-in link from that email
  const isLoginLink = useCallback(() => isSignInWithEmailLink(auth, window.location.href), [])

  // The email saved on this device when the link was sent ('' if opened on another device)
  const savedLinkEmail = useCallback(() => {
    try {
      return localStorage.getItem(LINK_EMAIL_KEY) || ''
    } catch {
      return ''
    }
  }, [])

  // Option 2 — step 2: finish signing in from the link
  async function loginWithLink(email, expectedRole) {
    if (isAdminSite) startAdminSession() // set before signing in, so the session check lets this login through
    const cred = await signInWithEmailLink(auth, email.trim().toLowerCase(), window.location.href)
    try {
      localStorage.removeItem(LINK_EMAIL_KEY)
    } catch {
      /* ignore */
    }
    return finishLogin(cred, expectedRole)
  }

  const logout = useCallback(() => {
    if (isAdminSite) endAdminSession()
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
        sendLoginLink,
        isLoginLink,
        savedLinkEmail,
        loginWithLink,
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
