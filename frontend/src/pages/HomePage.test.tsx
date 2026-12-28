import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '../context/ThemeProvider'
import { HomePage } from './HomePage'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.dataset.theme = 'light'
})

afterEach(cleanup)

describe('home page', () => {
  it('shows a theme toggle and role-based sign-in entry points', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </ThemeProvider>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Healthcare, working as one.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch to dark mode' }))
      .toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Patient care' }))
      .toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Clinical workspace' }))
      .toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Hospital operations' }))
      .toBeInTheDocument()
    expect(
      screen.getAllByRole('link').filter((link) => link.getAttribute('href') === '/login'),
    ).not.toHaveLength(0)
    expect(
      screen.getAllByRole('link').filter((link) => link.getAttribute('href') === '/register'),
    ).not.toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Switch to dark mode' }))

    expect(screen.getByRole('button', { name: 'Switch to light mode' }))
      .toBeInTheDocument()
  })
})
