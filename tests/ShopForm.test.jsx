// Workflow: Main Admin adds a shop
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ShopForm from '../src/components/ShopForm'

async function fill(user, overrides = {}) {
  const v = {
    name: 'Sparkle Car Wash',
    owner: 'Ravi Kumar',
    phone: '9876543210',
    address: 'MG Road, Bengaluru',
    email: 'owner@example.com',
    password: 'secret123',
    confirm: 'secret123',
    ...overrides,
  }
  await user.type(screen.getByLabelText(/Shop name/), v.name)
  await user.type(screen.getByLabelText(/Owner name/), v.owner)
  await user.type(screen.getByLabelText(/Phone number/), v.phone)
  await user.type(screen.getByLabelText(/Address/), v.address)
  await user.type(screen.getByLabelText(/Login email/), v.email)
  await user.type(screen.getByLabelText(/^Password/), v.password)
  await user.type(screen.getByLabelText(/Confirm password/), v.confirm)
}

describe('ShopForm (create)', () => {
  it('blocks mismatched passwords and does not submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ShopForm mode="create" onSubmit={onSubmit} submitLabel="Create shop" />)
    await fill(user, { confirm: 'different1' })
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create shop' }))
    expect(await screen.findByText('The two passwords do not match.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('requires a full address (same limit as the security rules)', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ShopForm mode="create" onSubmit={onSubmit} submitLabel="Create shop" />)
    await fill(user, { address: 'Hsr' })
    await user.click(screen.getByRole('button', { name: 'Create shop' }))
    expect(await screen.findByText(/full shop address/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('only allows digits in the phone field', async () => {
    const user = userEvent.setup()
    render(<ShopForm mode="create" onSubmit={vi.fn()} submitLabel="Create shop" />)
    await user.type(screen.getByLabelText(/Phone number/), '98ab76')
    expect(screen.getByLabelText(/Phone number/)).toHaveValue('9876')
  })

  it('submits once, without the confirm field', async () => {
    const user = userEvent.setup()
    let resolve
    const onSubmit = vi.fn(() => new Promise((r) => (resolve = r)))
    render(<ShopForm mode="create" onSubmit={onSubmit} submitLabel="Create shop" />)
    await fill(user)
    const button = screen.getByRole('button', { name: 'Create shop' })
    await user.click(button)
    await user.click(button) // double click must not submit twice
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('confirmPassword')
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ name: 'Sparkle Car Wash', adminPassword: 'secret123' })
    resolve()
  })
})
