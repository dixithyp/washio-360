// Calls to Washio 360's optional Cloud Functions (server code in /functions), Mumbai region.
import { getFunctions, httpsCallable } from 'firebase/functions'
import { app } from './config'

const functions = getFunctions(app, 'asia-south1')

// Deletes a shop owner's login while their shop is being deleted (Main Admin only)
export const deleteShopAdmin = httpsCallable(functions, 'deleteShopAdmin')
