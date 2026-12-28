import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes, Link } from 'react-router-dom'
import { store } from '../app/store'
import { PatientLayout } from '../components/layouts/PatientLayout'
import { ThemeProvider } from './ThemeProvider'
import { AuthPage } from '../pages/AuthPage'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.dataset.theme = 'light'
})

afterEach(() => {
  cleanup()
})

describe('global theme', () => {
  it('persists the choice and shares the same theme toggle across auth and portal layouts', async () => {
    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route
                element={
                  <AuthPage mode="login">
                    <Link to="/patient/dashboard">Open patient portal</Link>
                  </AuthPage>
                }
                path="/login"
              />
              <Route element={<PatientLayout />} path="/patient">
                <Route element={<p>Patient dashboard</p>} path="dashboard" />
              </Route>
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('smart-hospital-theme')).toBe('dark')

    fireEvent.click(screen.getByRole('link', { name: 'Open patient portal' }))
    expect(await screen.findByText('Patient dashboard')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch to light mode' }))
      .toBeInTheDocument()
  })

  it('restores a saved light or dark preference on initialization', () => {
    localStorage.setItem('smart-hospital-theme', 'dark')
    render(
      <ThemeProvider>
        <button
          aria-label="Switch to light mode"
          onClick={() => {
            document.documentElement.dataset.theme = 'clicked'
          }}
          type="button"
        >
          Theme content
        </button>
      </ThemeProvider>,
    )

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('smart-hospital-theme')).toBe('dark')
  })
})
