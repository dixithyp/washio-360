// Full Firestore database (with live updates), used by the dashboards.
import { getFirestore } from 'firebase/firestore'
import { app } from './config'

export const db = getFirestore(app)
