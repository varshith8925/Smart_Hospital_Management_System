import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { Dropdown, Modal } from './index'

function OverlayHarness() {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <button onClick={() => setModalOpen(true)} type="button">
        Open dialog
      </button>
      <Modal
        onClose={() => setModalOpen(false)}
        open={modalOpen}
        title="Accessible dialog"
      >
        <button type="button">First action</button>
        <button type="button">Last action</button>
      </Modal>
      <Dropdown label="Open account menu">
        <button type="button">Menu action</button>
      </Dropdown>
    </>
  )
}

afterEach(cleanup)

describe('shared overlays', () => {
  it('traps modal focus, closes on Escape, and restores focus', async () => {
    const user = userEvent.setup()
    render(<OverlayHarness />)
    const opener = screen.getByRole('button', { name: 'Open dialog' })

    await user.click(opener)

    const dialog = screen.getByRole('dialog', { name: 'Accessible dialog' })
    const closeButton = screen.getByRole('button', { name: 'Close dialog' })
    expect(closeButton).toHaveFocus()

    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Last action' })).toHaveFocus()
    expect(dialog).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('closes dropdowns on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    render(<OverlayHarness />)
    const trigger = screen.getByRole('button', { name: 'Open account menu' })

    await user.click(trigger)
    expect(screen.getByRole('button', { name: 'Menu action' })).toBeVisible()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('button', { name: 'Menu action' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
