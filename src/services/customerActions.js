// Customer edit / delete, plus an audit-trail entry when the Main Admin does it
// (shop owners can't write to the audit trail, so their own changes aren't logged).
import { deleteCustomer, updateCustomer } from './customerService'
import { logAction } from './auditService'
import { formatVehicleNumber } from '../utils/helpers'

export async function deleteCustomerAndLog(shopId, customer, isMainAdmin) {
  await deleteCustomer(shopId, customer.id)
  if (isMainAdmin) {
    await logAction({
      action: 'customer.delete',
      targetType: 'customer',
      targetId: customer.id,
      targetName: customer.fullName,
      details: `${formatVehicleNumber(customer.vehicleNumber || '')} · ${customer.mobile || ''}`,
    })
  }
}

export async function updateCustomerAndLog(shopId, before, values, isMainAdmin) {
  await updateCustomer(shopId, before.id, values)
  if (isMainAdmin) {
    const changes = ['fullName', 'mobile', 'vehicleNumber', 'vehicleType']
      .filter((k) => String(before[k] ?? '') !== String(k === 'vehicleNumber' ? values[k].toUpperCase().replace(/[^A-Z0-9]/g, '') : values[k]).trim())
      .join(', ')
    await logAction({
      action: 'customer.update',
      targetType: 'customer',
      targetId: before.id,
      targetName: values.fullName,
      details: changes ? `Changed: ${changes}` : 'Saved without changes',
    })
  }
}
