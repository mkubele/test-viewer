import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Routes, Route } from 'react-router-dom'
import { renderWithProviders } from '../setup/renderWithProviders'
import { server, http, HttpResponse } from '../setup/mswHandlers'
import RunDetail from '../../src/pages/RunDetail'

const PROJECT_ID = '1'
const RUN_ID = '42'

// Wrap RunDetail in a Route so useParams() receives projectId and runId
function renderRunDetail() {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId/runs/:runId" element={<RunDetail />} />
    </Routes>,
    { initialEntries: [`/projects/${PROJECT_ID}/runs/${RUN_ID}`] },
  )
}

// Shared projects stub
const projectsStub = http.get('/api/projects', () =>
  HttpResponse.json({ projects: [{ id: 1, name: 'P' }], pagination: {}, stats: {} })
)

const baseRun = {
  id: 42, run_name: 'Test Run', branch: null,
  total: 10, passed: 7, failed: 2, errors: 1, skipped: 0, duration: 5.5,
  suites: [
    {
      id: 1, name: 'Suite A',
      testCases: [
        { id: 101, name: 'Passing test', status: 'passed', time: 0.5, has_steps: 0, message: null, stack_trace: null, parameters: '[]', classname: null, suite_id: 1 },
        { id: 102, name: 'Failing test', status: 'failed', time: 0.3, has_steps: 0, message: 'AssertionError', stack_trace: null, parameters: '[]', classname: null, suite_id: 1 },
        { id: 103, name: 'Error test',   status: 'error',  time: 0.1, has_steps: 0, message: 'NullPointerException', stack_trace: null, parameters: '[]', classname: null, suite_id: 1 },
      ],
    },
  ],
}

describe('RunDetail', () => {
  test('Failed summary card shows run.failed + run.errors', async () => {
    server.use(
      projectsStub,
      http.get(`/api/projects/${PROJECT_ID}/runs/${RUN_ID}`, () => HttpResponse.json(baseRun)),
    )
    renderRunDetail()
    // failed(2) + errors(1) = 3 — the value shown in the Failed card
    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument())
  })

  test('"Failed Tests (N)" section counts both failed and error status cases', async () => {
    server.use(
      projectsStub,
      http.get(`/api/projects/${PROJECT_ID}/runs/${RUN_ID}`, () => HttpResponse.json(baseRun)),
    )
    renderRunDetail()
    await waitFor(() =>
      expect(screen.getByText(/Failed Tests \(2\)/i)).toBeInTheDocument()
    )
  })

  test('LazySteps fetch triggered only when has_steps=1 and case is expanded', async () => {
    let stepsFetched = false

    // Use a single failed case with has_steps=1 — it shows directly in
    // "Failed Tests" section so we don't need to expand a suite first.
    const runWithSteps = {
      id: 42, run_name: 'Test Run', branch: null,
      total: 1, passed: 0, failed: 1, errors: 0, skipped: 0, duration: 0.1,
      suites: [{
        id: 1, name: 'Suite',
        testCases: [{
          id: 999, name: 'Failed with steps', status: 'failed', time: 0.1,
          has_steps: 1, message: 'Error!', stack_trace: null,
          parameters: '[]', classname: null, suite_id: 1,
        }],
      }],
    }

    server.use(
      projectsStub,
      http.get(`/api/projects/${PROJECT_ID}/runs/${RUN_ID}`, () => HttpResponse.json(runWithSteps)),
      http.get(`/api/projects/${PROJECT_ID}/runs/${RUN_ID}/cases/999/steps`, () => {
        stepsFetched = true
        return HttpResponse.json([])
      }),
    )

    renderRunDetail()

    // Failed test case appears in "Failed Tests (1)" — no suite expansion needed
    await waitFor(() => expect(screen.getByText(/Failed Tests \(1\)/i)).toBeInTheDocument())
    await waitFor(() => expect(screen.getByText('Failed with steps')).toBeInTheDocument())

    // LazySteps not yet mounted (case not expanded)
    expect(stepsFetched).toBe(false)

    // Expand the case → LazySteps mounts → enabled=true → query fires immediately
    await userEvent.click(screen.getByText('Failed with steps'))

    await waitFor(() => expect(stepsFetched).toBe(true))
  })
})
