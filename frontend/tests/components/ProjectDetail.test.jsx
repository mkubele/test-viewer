import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../setup/renderWithProviders'
import { server, http, HttpResponse } from '../setup/mswHandlers'
import ProjectDetail from '../../src/pages/ProjectDetail'

const PROJECT_ID = '1'

describe('ProjectDetail', () => {
  describe('Runs tab', () => {
    test('renders project name', async () => {
      server.use(
        http.get('/api/projects/:id', () => HttpResponse.json({ id: 1, name: 'My Project', description: null })),
        http.get('/api/projects/:projectId/runs', () =>
          HttpResponse.json({ runs: [], pagination: { page: 1, limit: 15, total: 0, pages: 0 } })
        ),
        http.get('/api/projects/:projectId/trends', () => HttpResponse.json([])),
      )

      renderWithProviders(<ProjectDetail />, { initialEntries: [`/projects/${PROJECT_ID}`] })
      await waitFor(() => expect(screen.getByText('My Project')).toBeInTheDocument())
    })

    test('shows run table with failed = failed + errors combined', async () => {
      server.use(
        http.get('/api/projects/:id', () => HttpResponse.json({ id: 1, name: 'P', description: null })),
        http.get('/api/projects/:projectId/runs', () =>
          HttpResponse.json({
            runs: [{
              id: 1, run_name: 'Run 1', branch: null, uploaded_at: '2026-01-01 00:00:00',
              total: 10, passed: 7, failed: 2, errors: 1, skipped: 0, duration: 5.0,
            }],
            pagination: { page: 1, limit: 15, total: 1, pages: 1 },
          })
        ),
        http.get('/api/projects/:projectId/trends', () => HttpResponse.json([])),
      )

      renderWithProviders(<ProjectDetail />, { initialEntries: [`/projects/${PROJECT_ID}`] })
      // failed column = failed + errors = 2 + 1 = 3
      await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument())
    })
  })

  describe('Test History tab', () => {
    test('shows "Test History" tab button', async () => {
      renderWithProviders(<ProjectDetail />, { initialEntries: [`/projects/${PROJECT_ID}`] })
      await waitFor(() => expect(screen.getByRole('button', { name: /test history/i })).toBeInTheDocument())
    })
  })
})
