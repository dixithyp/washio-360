// Audit trail of important Main Admin actions (Firestore: auditLogs/{id}).
// Security rules allow only the Main Admin to write entries, only as themselves,
// and nobody can edit or delete an entry afterwards.
import { addDoc, collection, limit as limitTo, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/db'
import { auth } from '../firebase/auth'

export const AUDIT_ACTIONS = {
  'shop.create': 'Shop created',
  'shop.update': 'Shop updated',
  'shop.delete': 'Shop deleted',
  'admin.passwordReset': 'Password reset sent',
  'customer.update': 'Customer updated',
  'customer.delete': 'Customer deleted',
  'customer.vehicleUpdate': 'Vehicle number changed',
}

export function actionLabel(action) {
  return AUDIT_ACTIONS[action] || action
}

// Records an action. Never throws: a failed log must not undo or block the real action.
export async function logAction({ action, targetType, targetId = '', targetName = '', details = '' }) {
  const user = auth.currentUser
  if (!user) return
  try {
    await addDoc(collection(db, 'auditLogs'), {
      action,
      targetType,
      targetId,
      targetName,
      details,
      actorUid: user.uid,
      actorEmail: user.email || '',
      createdAt: serverTimestamp(),
    })
  } catch (err) {
    console.warn('Could not write audit log entry:', err?.code || err)
  }
}

// Live list of the latest entries (newest first).
export function listenToAuditLogs(onData, onError, max = 500) {
  const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limitTo(max))
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  )
}
