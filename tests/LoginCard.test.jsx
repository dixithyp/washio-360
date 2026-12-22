// Workflow: signing in. Main Admin and shop owners share ONE login page (/login);
// the account's role decides which dashboard opens.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const auth = {
  user: null,
  loading: false,
  login: vi.fn(),
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
  resetPassword: vi.fn(),
}
vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => auth,
  HOME_FOR_ROLE: { super_admin: '/admin', shop_admin: '/shop' },
}))

const { default: LoginCard } = await import('../src/components/LoginCard')

beforeEach(() => {
  for (const fn of [auth.login, auth.loginWithGoogle, auth.logout, auth.resetPassword]) fn.mockReset()
})

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginCard />} />
        <Route path="/shop" element={<p>Shop dashboard</p>} />
        <Route path="/admin" element={<p>Admin dashboard</p>} />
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

  it('a shop owner lands on the shop dashboard', async () => {
    const user = userEvent.setup()
    auth.login.mockResolvedValue({ role: 'shop_admin' })
    renderLogin()
    await user.type(screen.getByLabelText('Email'), 'owner@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: /^Sign in/ }))
    expect(await screen.findByText('Shop dashboard')).toBeInTheDocument()
    expect(auth.login).toHaveBeenCalledWith('owner@example.com', 'secret123')
  })

  it('a Main Admin lands on the admin dashboard', async () => {
    const user = userEvent.setup()
    auth.login.mockResolvedValue({ role: 'super_admin' })
    renderLogin()
    await user.type(screen.getByLabelText('Email'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: /^Sign in/ }))
    expect(await screen.findByText('Admin dashboard')).toBeInTheDocument()
  })
})

describe('LoginCard – Google', () => {
  it('has no email-link option any more', () => {
    renderLogin()
    expect(screen.queryByRole('button', { name: /Email link/ })).not.toBeInTheDocument()
  })

  it('signs in with Google and opens the right dashboard', async () => {
    const user = userEvent.setup()
    auth.loginWithGoogle.mockResolvedValue({ role: 'super_admin' })
    renderLogin()
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect(await screen.findByText('Admin dashboard')).toBeInTheDocument()
  })

  it('shows why an unregistered Google account cannot sign in', async () => {
    const user = userEvent.setup()
    auth.loginWithGoogle.mockRejectedValue(new Error('This account is not registered with Washio 360.'))
    renderLogin()
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect(await screen.findByText(/not registered with Washio 360/)).toBeInTheDocument()
  })

  it('closing the Google window shows no error', async () => {
    const user = userEvent.setup()
    auth.loginWithGoogle.mockRejectedValue({ code: 'auth/popup-closed-by-user' })
    renderLogin()
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled()
  })
})
