import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import StepTree from '../../src/components/StepTree'

describe('StepTree', () => {
  test('renders nothing when steps is empty', () => {
    const { container } = render(<StepTree steps={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  test('renders nothing when steps is null', () => {
    const { container } = render(<StepTree steps={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  test('renders step count button', () => {
    const steps = [
      { name: 'Step 1', status: 'passed', steps: [], attachments: [] },
    ]
    render(<StepTree steps={steps} />)
    expect(screen.getByText(/Steps \(1\)/)).toBeInTheDocument()
  })

  test('shows step names when expanded', () => {
    const steps = [
      { name: 'My Step', status: 'passed', steps: [], attachments: [] },
    ]
    render(<StepTree steps={steps} />)
    expect(screen.getByText('My Step')).toBeInTheDocument()
  })

  test('toggles collapsed/expanded on button click', async () => {
    const steps = [
      { name: 'My Step', status: 'passed', steps: [], attachments: [] },
    ]
    render(<StepTree steps={steps} />)
    const btn = screen.getByText(/Steps \(1\)/)
    await userEvent.click(btn)
    expect(screen.queryByText('My Step')).not.toBeInTheDocument()
  })
})
