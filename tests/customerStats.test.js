// Dashboard totals: as few Firestore count queries as possible (each one costs reads).
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getCountFromServer = vi.fn()
vi.mock('../src/firebase/db', () => ({ db: {} }))
vi.mock('firebase/firestore', async (original) => ({
  ...(await original()),
  collection: () => 'all',
  where: (field, _op, value) => (field === 'vehicleType' ? value : field),
  query: (_ref, filter) => filter,
  getCountFromServer: (q) => getCountFromServer(q),
}))

const { getCustomerStats } = await import('../src/services/customerService')

describe('getCustomerStats', () => {
  beforeEach(() => {
    const counts = { all: 337, Car: 200, createdAt: 4 }
    getCountFromServer.mockReset().mockImplementation(async (q) => ({ data: () => ({ count: counts[q] }) }))
  })

  it('works out bikes from the total and cars with only two count queries', async () => {
    expect(await getCustomerStats('shop1')).toEqual({ total: 337, cars: 200, bikes: 137 })
    expect(getCountFromServer).toHaveBeenCalledTimes(2)
  })

  it("adds today's count only when asked", async () => {
    expect(await getCustomerStats('shop1', { withToday: true })).toEqual({ total: 337, cars: 200, bikes: 137, today: 4 })
    expect(getCountFromServer).toHaveBeenCalledTimes(3)
  })
})
