import { render, screen } from '@testing-library/react'
import TestResultBadge from '../../src/components/TestResultBadge'

describe('TestResultBadge', () => {
  test.each([
    ['passed',  'text-green-400'],
    ['failed',  'text-red-400'],
    ['skipped', 'text-yellow-400'],
    ['error',   'text-orange-400'],
    ['unknown', 'text-gray-400'],
  ])('renders "%s" status with correct class', (status, expectedClass) => {
    render(<TestResultBadge status={status} />)
    expect(screen.getByText(status)).toHaveClass(expectedClass)
  })

  test('renders the status text as content', () => {
    render(<TestResultBadge status="passed" />)
    expect(screen.getByText('passed')).toBeInTheDocument()
  })
})
