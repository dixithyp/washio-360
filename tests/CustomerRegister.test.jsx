// Workflow: a customer scans a QR code and registers
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const getPublicShop = vi.fn()
const registerCustomer = vi.fn()
vi.mock('../src/services/publicService', () => ({
  getPublicShop: (...a) => getPublicShop(...a),
  registerCustomer: (...a) => registerCustomer(...a),
}))

const { default: CustomerRegister } = await import('../src/pages/customer/CustomerRegister')

let now
beforeEach(() => {
  now = 1_000_000
  vi.spyOn(Date, 'now').mockImplementation(() => now)
  getPublicShop.mockReset()
  registerCustomer.mockReset()
})
afterEach(() => vi.restoreAllMocks())

function open(shopId = 'shop1') {
  return render(
    <MemoryRouter initialEntries={[`/register/${shopId}`]}>
      <Routes>
        <Route path="/register/:shopId" element={<CustomerRegister />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillValid(user) {
  await user.type(screen.getByLabelText('Full name'), 'Asha Rao')
  await user.type(screen.getByLabelText('Mobile number'), '9876543210')
  const vehicle = screen.getByLabelText('Vehicle registration number')
  await user.clear(vehicle)
  await user.type(vehicle, 'KA19AB1234')
}

describe('Customer QR registration', () => {
  it('shows the shop name and registers a valid customer', async () => {
    getPublicShop.mockResolvedValue({ id: 'shop1', name: 'Sparkle Car Wash', active: true })
    registerCustomer.mockResolvedValue({})
    const user = userEvent.setup()
    open()
    expect(await screen.findByRole('heading', { name: 'Sparkle Car Wash' })).toBeInTheDocument()
    await fillValid(user)
    now += 10_000 // a real person takes a few seconds
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText('Registration successful!')).toBeInTheDocument()
    expect(registerCustomer).toHaveBeenCalledWith('shop1', expect.objectContaining({ fullName: 'Asha Rao', mobile: '9876543210', vehicleType: 'Car' }))
  })

  it('keeps name and mobile for "Register another vehicle"', async () => {
    getPublicShop.mockResolvedValue({ id: 'shop1', name: 'Sparkle', active: true })
    registerCustomer.mockResolvedValue({})
    const user = userEvent.setup()
    open()
    await screen.findByRole('heading', { name: 'Sparkle' })
    await fillValid(user)
    now += 10_000
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await user.click(await screen.findByRole('button', { name: 'Register another vehicle' }))
    expect(screen.getByLabelText('Full name')).toHaveValue('Asha Rao')
    expect(screen.getByLabelText('Mobile number')).toHaveValue('9876543210')
    expect(screen.getByLabelText('Vehicle registration number')).toHaveValue('KA-19')
  })

  it('rejects an invalid mobile number without saving', async () => {
    getPublicShop.mockResolvedValue({ id: 'shop1', name: 'Sparkle', active: true })
    const user = userEvent.setup()
    open()
    await screen.findByRole('heading', { name: 'Sparkle' })
    await user.type(screen.getByLabelText('Full name'), 'Asha Rao')
    await user.type(screen.getByLabelText('Mobile number'), '12345')
    now += 10_000
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText(/exactly 10 digits/)).toBeInTheDocument()
    expect(registerCustomer).not.toHaveBeenCalled()
  })

  it('anti-spam: an instant submit is held back and nothing is saved', async () => {
    getPublicShop.mockResolvedValue({ id: 'shop1', name: 'Sparkle', active: true })
    const user = userEvent.setup()
    open()
    await screen.findByRole('heading', { name: 'Sparkle' })
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: 'Submit' })) // no time passed
    expect(await screen.findByText(/check your details/)).toBeInTheDocument()
    expect(registerCustomer).not.toHaveBeenCalled()
  })

  it('shows a clear message for an unknown or paused shop', async () => {
    getPublicShop.mockResolvedValueOnce(null)
    open('missing')
    expect(await screen.findByText('Shop not found')).toBeInTheDocument()
  })
})
