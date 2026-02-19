import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

const defaultHandlers = [
  http.get('/api/projects', () =>
    HttpResponse.json({
      projects: [],
      pagination: { page: 1, limit: 12, total: 0, pages: 0 },
      stats: { total_projects: 0, total_runs: 0, avg_pass_rate: 0 },
    })
  ),
  http.post('/api/projects', () => HttpResponse.json({ id: 1, name: 'New Project' }, { status: 201 })),
  http.get('/api/projects/:id', () => HttpResponse.json({ id: 1, name: 'Project 1', description: null })),
  http.delete('/api/projects/:id', () => HttpResponse.json({ message: 'Project deleted' })),
  http.get('/api/projects/:projectId/runs', () =>
    HttpResponse.json({ runs: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } })
  ),
  http.post('/api/projects/:projectId/runs', () => HttpResponse.json({ id: 1 }, { status: 201 })),
  http.get('/api/projects/:projectId/runs/:runId', () =>
    HttpResponse.json({ id: 1, total: 0, passed: 0, failed: 0, errors: 0, skipped: 0, duration: 0, suites: [] })
  ),
  http.delete('/api/projects/:projectId/runs/:runId', () => HttpResponse.json({ message: 'Run deleted' })),
  http.get('/api/projects/:projectId/trends', () => HttpResponse.json([])),
  http.get('/api/projects/:projectId/tests', () =>
    HttpResponse.json({ tests: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } })
  ),
  http.get('/api/projects/:projectId/tests/trend', () => HttpResponse.json([])),
  http.get('/api/projects/:projectId/runs/:runId/cases/:caseId/steps', () => HttpResponse.json([])),
]

export const server = setupServer(...defaultHandlers)
export { http, HttpResponse }
