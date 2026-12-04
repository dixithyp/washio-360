// Workflow: signing in (Main Admin and Shop owner share this login screen)
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const auth = {
  login: vi.fn(),
  sendLoginLink: vi.fn(),
  isLoginLink: vi.fn(() => false),
  savedLinkEmail: vi.fn(() => ''),
  loginWithLink: vi.fn(),
  resetPassword: vi.fn(),
}
vi.mock('../src/context/AuthContext', () => ({ useAuth: () => auth }))

const { default: LoginCard } = await import('../src/components/LoginCard')

beforeEach(() => {
  Object.values(auth).forEach((fn) => fn.mockClear())
  auth.isLoginLink.mockReturnValue(false)
  auth.savedLinkEmail.mockReturnValue('')
})

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/shop/login']}>
      <Routes>
        <Route path="/shop/login" element={<LoginCard title="Login" subtitle="Sign in" role="shop_admin" redirectTo="/shop" />} />
        <Route path="/shop" element={<p>Dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginCard – password', () => {
  it('shows and hides the password', async () => {
    const user = userEvent.setup()
    renderLogin()
    const field = screen.getByLabelText('Password')
    await user.type(field, 'secret123')
    expect(field).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(field).toHaveAttribute('type', 'text')
    expect(field).toHaveValue('secret123')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(field).toHaveAttribute('type', 'password')
  })

  it('the show-password button does not submit the form', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(auth.login).not.toHaveBeenCalled()
  })
})

describe('LoginCard – email sign-in link', () => {
  it('sends a sign-in link and asks the user to check their email', async () => {
    const user = userEvent.setup()
    auth.sendLoginLink.mockResolvedValue()
    renderLogin()
    await user.click(screen.getByRole('button', { name: 'Email link' }))
    await user.type(screen.getByLabelText('Email'), 'owner@example.com')
    await user.click(screen.getByRole('button', { name: /Email me a sign-in link/ }))
    expect(auth.sendLoginLink).toHaveBeenCalledWith('owner@example.com')
    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Resend link in/ })).toBeDisabled()
  })

  it('opening the link on the same device signs in straight away', async () => {
    auth.isLoginLink.mockReturnValue(true)
    auth.savedLinkEmail.mockReturnValue('owner@example.com')
    auth.loginWithLink.mockResolvedValue({ role: 'shop_admin' })
    renderLogin()
    expect(await screen.findByText('Dashboard')).toBeInTheDocument()
    expect(auth.loginWithLink).toHaveBeenCalledWith('owner@example.com', 'shop_admin')
  })

  it('on another device, asks to confirm the email first', async () => {
    const user = userEvent.setup()
    auth.isLoginLink.mockReturnValue(true)
    auth.savedLinkEmail.mockReturnValue('')
    auth.loginWithLink.mockResolvedValue({ role: 'shop_admin' })
    renderLogin()
    expect(screen.getByRole('heading', { name: 'Confirm your email' })).toBeInTheDocument()
    expect(auth.loginWithLink).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText('Email'), 'owner@example.com')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Dashboard')).toBeInTheDocument()
    expect(auth.loginWithLink).toHaveBeenCalledWith('owner@example.com', 'shop_admin')
  })

  it('an expired link shows a clear message', async () => {
    auth.isLoginLink.mockReturnValue(true)
    auth.savedLinkEmail.mockReturnValue('owner@example.com')
    auth.loginWithLink.mockRejectedValue({ code: 'auth/invalid-action-code' })
    renderLogin()
    expect(await screen.findByText(/expired or was already used/)).toBeInTheDocument()
  })
})
