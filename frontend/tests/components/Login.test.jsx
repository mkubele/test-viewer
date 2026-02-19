import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { server, http, HttpResponse } from '../setup/mswHandlers'
import Login from '../../src/pages/Login'

// Mock useNavigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useNavigate: () => mockNavigate }
})

function renderLogin() {
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  )
}

describe('Login', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
  })

  test('successful login saves credentials to localStorage and navigates to /dashboard', async () => {
    server.use(
      http.get('/api/projects', () => HttpResponse.json({ projects: [], pagination: {}, stats: {} }))
    )

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/username/i), 'admin')
    await userEvent.type(screen.getByPlaceholderText(/password/i), 'secret')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(localStorage.getItem('rv_user')).toBe('admin')
      expect(localStorage.getItem('rv_pass')).toBe('secret')
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  test('401 response shows error message and clears localStorage', async () => {
    server.use(
      http.get('/api/projects', () => new HttpResponse(null, { status: 401 }))
    )

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/username/i), 'admin')
    await userEvent.type(screen.getByPlaceholderText(/password/i), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByText(/invalid username or password/i)).toBeInTheDocument()
    })
    expect(localStorage.getItem('rv_user')).toBeNull()
    expect(localStorage.getItem('rv_pass')).toBeNull()
  })

  test('network error shows "Could not connect to server"', async () => {
    server.use(
      http.get('/api/projects', () => HttpResponse.error())
    )

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/username/i), 'admin')
    await userEvent.type(screen.getByPlaceholderText(/password/i), 'pass')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByText(/could not connect to server/i)).toBeInTheDocument()
    })
  })
})
