// Accessibility: confirmation pop-ups
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConfirmDialog from '../src/components/ui/ConfirmDialog'

describe('ConfirmDialog', () => {
  it('focuses Cancel for dangerous actions and closes with Esc', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(<ConfirmDialog open title="Delete shop?" message="Gone forever" confirmLabel="Delete shop" onConfirm={vi.fn()} onCancel={onCancel} />)
    expect(screen.getByRole('dialog', { name: 'Delete shop?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalled()
  })

  it('keeps Tab inside the dialog', async () => {
    const user = userEvent.setup()
    render(<ConfirmDialog open title="Log out?" message="Sure?" confirmLabel="Log out" tone="primary" onConfirm={vi.fn()} onCancel={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Log out' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Log out' })).toHaveFocus()
  })

  it('cannot be closed while busy', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(<ConfirmDialog open busy title="Deleting" message="…" onConfirm={vi.fn()} onCancel={onCancel} />)
    await user.keyboard('{Escape}')
    expect(onCancel).not.toHaveBeenCalled()
  })
})
