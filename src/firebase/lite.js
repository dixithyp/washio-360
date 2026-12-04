// Firestore "Lite": a much smaller version of the database library for simple
// one-off reads and writes (no live updates). Used only by the public QR page,
// so customers' phones download far less code.
import { getFirestore } from 'firebase/firestore/lite'
import { app } from './config'

export const liteDb = getFirestore(app)
