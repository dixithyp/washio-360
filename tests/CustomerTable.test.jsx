// Workflow: shop owner / admin views, searches and pages through customers
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../src/services/customerService', () => ({ updateCustomerVehicleNumber: vi.fn() }))
vi.mock('../src/services/auditService', () => ({ logAction: vi.fn() }))

const { default: CustomerTable } = await import('../src/components/CustomerTable')

const ts = (d) => ({ toDate: () => d })
const customers = [
  { id: '1', fullName: 'Asha Rao', mobile: '9876543210', vehicleNumber: 'KA19AB1234', vehicleType: 'Car', createdAt: ts(new Date()) },
  { id: '2', fullName: 'Ravi Kumar', mobile: '9123456780', vehicleNumber: 'KA05MN2222', vehicleType: 'Bike', createdAt: ts(new Date()) },
]

function renderTable(props = {}) {
  return render(
    <MemoryRouter>
      <CustomerTable customers={customers} loading={false} error="" shopId="shop1" {...props} />
    </MemoryRouter>,
  )
}

describe('CustomerTable', () => {
  it('renders without crashing and lists customers', () => {
    renderTable()
    expect(screen.getAllByText('Asha Rao').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ravi Kumar').length).toBeGreaterThan(0)
  })

  it('searches by name', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.type(screen.getByPlaceholderText(/Search by name/), 'ravi')
    expect(screen.queryAllByText('Asha Rao')).toHaveLength(0)
    expect(screen.getAllByText('Ravi Kumar').length).toBeGreaterThan(0)
  })

  it('opens the vehicle edit pop-up with focus in the input, and Esc closes it', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.click(screen.getAllByRole('button', { name: /Edit vehicle number for Asha Rao/ })[0])
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByLabelText('Vehicle registration number')).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows "Load older customers" when more exist on the server', async () => {
    const user = userEvent.setup()
    const onLoadMore = vi.fn()
    renderTable({ hasMore: true, onLoadMore, totalCount: 350 })
    expect(screen.getByText(/of 350/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Load older customers/ }))
    expect(onLoadMore).toHaveBeenCalled()
  })
})
