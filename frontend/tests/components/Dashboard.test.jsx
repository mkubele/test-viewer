import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../setup/renderWithProviders'
import { server, http, HttpResponse } from '../setup/mswHandlers'
import Dashboard from '../../src/pages/Dashboard'

describe('Dashboard', () => {
  test('renders project cards from API response', async () => {
    server.use(
      http.get('/api/projects', () =>
        HttpResponse.json({
          projects: [
            { id: 1, name: 'Alpha', description: null, latest_total: 10, latest_passed: 9, latest_failed: 1, latest_errors: 0, latest_skipped: 0, latest_run_at: '2026-01-01 00:00:00' },
            { id: 2, name: 'Beta', description: null, latest_total: null, latest_passed: null, latest_failed: null, latest_errors: null, latest_skipped: null, latest_run_at: null },
          ],
          pagination: { page: 1, limit: 12, total: 2, pages: 1 },
          stats: { total_projects: 2, total_runs: 5, avg_pass_rate: 90 },
        })
      )
    )

    renderWithProviders(<Dashboard />)

    await waitFor(() => {
      expect(screen.getByText('Alpha')).toBeInTheDocument()
      expect(screen.getByText('Beta')).toBeInTheDocument()
    })
  })

  test('shows "No runs yet" for projects without runs', async () => {
    server.use(
      http.get('/api/projects', () =>
        HttpResponse.json({
          projects: [{ id: 1, name: 'Empty', description: null, latest_total: null, latest_passed: null, latest_failed: null, latest_errors: null, latest_skipped: null, latest_run_at: null }],
          pagination: { page: 1, limit: 12, total: 1, pages: 1 },
          stats: { total_projects: 1, total_runs: 0, avg_pass_rate: 0 },
        })
      )
    )

    renderWithProviders(<Dashboard />)
    await waitFor(() => expect(screen.getByText('No runs yet')).toBeInTheDocument())
  })

  test('create project modal: validates blank name', async () => {
    renderWithProviders(<Dashboard />)
    await userEvent.click(screen.getByRole('button', { name: /new project/i }))
    await userEvent.click(screen.getByRole('button', { name: /^create$/i }))
    await waitFor(() => expect(screen.getByText(/name is required/i)).toBeInTheDocument())
  })

  test('create project modal: handles 409 conflict', async () => {
    server.use(
      http.post('/api/projects', () =>
        HttpResponse.json({ error: 'A project with this name already exists' }, { status: 409 })
      )
    )

    renderWithProviders(<Dashboard />)
    await userEvent.click(screen.getByRole('button', { name: /new project/i }))
    await userEvent.type(screen.getByPlaceholderText(/e\.g\./i), 'Duplicate')
    await userEvent.click(screen.getByRole('button', { name: /^create$/i }))

    await waitFor(() =>
      expect(screen.getByText(/already exists/i)).toBeInTheDocument()
    )
  })

  test('create project modal: closes on success', async () => {
    server.use(
      http.post('/api/projects', () => HttpResponse.json({ id: 99, name: 'New One' }, { status: 201 }))
    )

    renderWithProviders(<Dashboard />)
    await userEvent.click(screen.getByRole('button', { name: /new project/i }))
    await userEvent.type(screen.getByPlaceholderText(/e\.g\./i), 'New One')
    await userEvent.click(screen.getByRole('button', { name: /^create$/i }))

    await waitFor(() =>
      expect(screen.queryByText('Create New Project')).not.toBeInTheDocument()
    )
  })
})
