// Workflow: shop owner / admin views, searches and pages through customers (50 at a time)
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { DOUBLE_CLICK_WAIT } from '../src/hooks/useRowClicks'

const fetchCustomerPage = vi.fn()
const countCustomerMatches = vi.fn()
const deleteCustomerAndLog = vi.fn()
vi.mock('../src/services/customerService', () => ({
  CUSTOMER_PAGE_SIZE: 50,
  SORT_OPTIONS: [
    { value: 'newest', label: 'Newest first' },
    { value: 'name', label: 'Name (A–Z)' },
  ],
  fetchCustomerPage: (...a) => fetchCustomerPage(...a),
  countCustomerMatches: (...a) => countCustomerMatches(...a),
}))
vi.mock('../src/services/customerActions', () => ({ deleteCustomerAndLog: (...a) => deleteCustomerAndLog(...a) }))

const { default: CustomerTable } = await import('../src/components/CustomerTable')

const ts = (d) => ({ toDate: () => d })
const asha = { id: '1', fullName: 'Asha Rao', mobile: '9876543210', vehicleNumber: 'KA19AB1234', vehicleType: 'Car', visitNumber: 2, createdAt: ts(new Date()) }
const ravi = { id: '2', fullName: 'Ravi Kumar', mobile: '9123456780', vehicleNumber: 'KA05MN2222', vehicleType: 'Bike', createdAt: ts(new Date()) }

function renderTable() {
  return render(
    <MemoryRouter>
      <CustomerTable shopId="shop1" detailPath="/shop/customers" />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchCustomerPage.mockReset()
  countCustomerMatches.mockReset()
  deleteCustomerAndLog.mockReset()
  fetchCustomerPage.mockResolvedValue({ customers: [asha, ravi], cursor: 'c2', hasMore: false })
  countCustomerMatches.mockResolvedValue(2)
})

describe('CustomerTable', () => {
  it('loads the first page and shows how many match', async () => {
    renderTable()
    expect((await screen.findAllByText('Asha Rao')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ravi Kumar').length).toBeGreaterThan(0)
    await waitFor(() => expect(screen.getByText(/Showing/).textContent).toMatch(/2\s*of\s*2/))
    // Second visit shows "2"
    expect(screen.getAllByTitle('Visit number 2').length).toBeGreaterThan(0)
    expect(fetchCustomerPage).toHaveBeenCalledTimes(1)
  })

  it('searches on the server only after typing pauses', async () => {
    const user = userEvent.setup()
    renderTable()
    await screen.findAllByText('Asha Rao')
    fetchCustomerPage.mockResolvedValue({ customers: [asha], cursor: 'c1', hasMore: false })
    await user.type(screen.getByLabelText('Search customers'), 'Asha')
    await waitFor(() => expect(fetchCustomerPage).toHaveBeenLastCalledWith('shop1', expect.objectContaining({ search: 'Asha' })))
    // One query for the first page + one for the finished search — not one per letter
    expect(fetchCustomerPage).toHaveBeenCalledTimes(2)
    await waitFor(() => expect(screen.queryAllByText('Ravi Kumar')).toHaveLength(0))
  })

  it('"View more" downloads only the next page and adds it below', async () => {
    const user = userEvent.setup()
    fetchCustomerPage.mockResolvedValueOnce({ customers: [asha], cursor: 'cursor-1', hasMore: true })
    renderTable()
    const more = await screen.findByRole('button', { name: /View more/ })
    fetchCustomerPage.mockResolvedValueOnce({ customers: [ravi], cursor: 'cursor-2', hasMore: false })
    await user.click(more)
    expect(fetchCustomerPage).toHaveBeenLastCalledWith('shop1', expect.any(Object), 'cursor-1')
    expect((await screen.findAllByText('Ravi Kumar')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Asha Rao').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /View more/ })).not.toBeInTheDocument()
  })

  it('Filters panel applies all choices at once, shows a chip, and Sort by is separate', async () => {
    const user = userEvent.setup()
    renderTable()
    await screen.findAllByText('Asha Rao')
    expect(screen.getByLabelText('Sort by')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Filters/ }))
    await user.selectOptions(screen.getByLabelText('Vehicle type'), 'Car')
    await user.selectOptions(screen.getByLabelText('Registration date'), 'today')
    expect(fetchCustomerPage).toHaveBeenCalledTimes(1) // nothing fetched until Apply
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    await waitFor(() =>
      expect(fetchCustomerPage).toHaveBeenLastCalledWith('shop1', expect.objectContaining({ vehicleType: 'Car', datePreset: 'today' })),
    )
    expect(fetchCustomerPage).toHaveBeenCalledTimes(2) // one query for both changes
    expect(screen.getByRole('button', { name: 'Remove filter: Cars only' })).toBeInTheDocument()
  })

  it('deletes a customer from the ⋮ menu after confirming', async () => {
    const user = userEvent.setup()
    deleteCustomerAndLog.mockResolvedValue()
    renderTable()
    await screen.findAllByText('Asha Rao')
    await user.click(screen.getAllByRole('button', { name: 'Actions for Asha Rao' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete customer?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete customer' }))
    expect(deleteCustomerAndLog).toHaveBeenCalledWith('shop1', asha, false)
    await waitFor(() => expect(screen.queryAllByText('Asha Rao')).toHaveLength(0))
  })
})

// Single click = view, double click = edit, right click = actions
describe('CustomerTable – opening a customer', () => {
  function Opened() {
    const { pathname, search } = useLocation()
    return <p data-testid="opened">{pathname + search}</p>
  }

  function renderWithDetails() {
    return render(
      <MemoryRouter initialEntries={['/shop/customers']}>
        <Routes>
          <Route path="/shop/customers" element={<CustomerTable shopId="shop1" detailPath="/shop/customers" />} />
          <Route path="/shop/customers/:customerId" element={<Opened />} />
        </Routes>
      </MemoryRouter>,
    )
  }

  const ashaRow = () => screen.getByRole('row', { name: /Asha Rao\. Press Enter to view/ })

  it('a single click opens the customer to view (not edit)', async () => {
    const user = userEvent.setup()
    renderWithDetails()
    await screen.findAllByText('Asha Rao')
    await user.click(within(ashaRow()).getByText('9876543210'))
    expect(await screen.findByTestId('opened')).toHaveTextContent(/^\/shop\/customers\/1$/)
  })

  it('a double click opens the customer to edit', async () => {
    const user = userEvent.setup()
    renderWithDetails()
    await screen.findAllByText('Asha Rao')
    await user.dblClick(within(ashaRow()).getByText('9876543210'))
    expect(await screen.findByTestId('opened')).toHaveTextContent('/shop/customers/1?mode=edit')
  })

  it('a right click shows View, Edit and Delete without opening the customer', async () => {
    const user = userEvent.setup()
    renderWithDetails()
    await screen.findAllByText('Asha Rao')
    await user.pointer({ keys: '[MouseRight]', target: within(ashaRow()).getByText('9876543210') })
    const menu = screen.getByRole('menu')
    expect(within(menu).getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['View', 'Edit', 'Delete'])
    await new Promise((r) => setTimeout(r, DOUBLE_CLICK_WAIT + 50))
    expect(screen.queryByTestId('opened')).not.toBeInTheDocument()
  })

  it('the ⋮ button opens the menu, not the customer', async () => {
    const user = userEvent.setup()
    renderWithDetails()
    await screen.findAllByText('Asha Rao')
    await user.click(within(ashaRow()).getByRole('button', { name: 'Actions for Asha Rao' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, DOUBLE_CLICK_WAIT + 50))
    expect(screen.queryByTestId('opened')).not.toBeInTheDocument()
  })
})
