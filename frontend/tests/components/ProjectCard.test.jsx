import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ProjectCard from '../../src/components/ProjectCard'

function renderCard(project) {
  return render(
    <MemoryRouter>
      <ProjectCard project={project} />
    </MemoryRouter>
  )
}

const baseProject = {
  id: 1,
  name: 'Test Project',
  description: null,
  latest_total: null,
  latest_passed: null,
  latest_failed: null,
  latest_errors: null,
  latest_skipped: null,
  latest_run_at: null,
}

describe('ProjectCard', () => {
  test('renders project name', () => {
    renderCard(baseProject)
    expect(screen.getByText('Test Project')).toBeInTheDocument()
  })

  test('renders "No runs yet" when latest_total is null', () => {
    renderCard(baseProject)
    expect(screen.getByText('No runs yet')).toBeInTheDocument()
  })

  test('failed count = latest_failed + latest_errors', () => {
    renderCard({ ...baseProject, latest_total: 10, latest_passed: 7, latest_failed: 2, latest_errors: 1, latest_skipped: 0 })
    // Failed: 2+1=3
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  test('shows green border class when pass rate > 90%', () => {
    const { container } = renderCard({
      ...baseProject, latest_total: 10, latest_passed: 10, latest_failed: 0, latest_errors: 0, latest_skipped: 0,
    })
    expect(container.firstChild.className).toMatch(/border-green/)
  })

  test('shows yellow border class when pass rate is 70-90%', () => {
    const { container } = renderCard({
      ...baseProject, latest_total: 10, latest_passed: 8, latest_failed: 2, latest_errors: 0, latest_skipped: 0,
    })
    expect(container.firstChild.className).toMatch(/border-yellow/)
  })

  test('shows red border class when pass rate < 70%', () => {
    const { container } = renderCard({
      ...baseProject, latest_total: 10, latest_passed: 5, latest_failed: 5, latest_errors: 0, latest_skipped: 0,
    })
    expect(container.firstChild.className).toMatch(/border-red/)
  })
})
