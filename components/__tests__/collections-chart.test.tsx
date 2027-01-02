import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { CollectionsChart } from '@/components/dashboard/collections-chart'
import type { ChartPoint } from '@/lib/month-billing'

const points: ChartPoint[] = [
  { monthKey: '2026-08-01', amount: 0, selected: false },
  { monthKey: '2026-09-01', amount: 500, selected: false },
  { monthKey: '2026-10-01', amount: 1000, selected: false },
  { monthKey: '2026-11-01', amount: 0, selected: false },
  { monthKey: '2026-12-01', amount: 250, selected: false },
  { monthKey: '2027-01-01', amount: 1250, selected: true },
]

describe('CollectionsChart', () => {
  it('shows the selected month readout and one bar per month', () => {
    render(<CollectionsChart points={points} />)
    expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(6)
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('1,250 ج.م')
    expect(screen.getAllByText(/يناير/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByLabelText(/سبتمبر ٢٠٢٦: 500 ج\.م/)).toBeInTheDocument()
  })

  it('tap/click another bar updates the live readout', () => {
    render(<CollectionsChart points={points} />)
    fireEvent.click(screen.getByLabelText(/أكتوبر ٢٠٢٦: 1,000 ج\.م/))
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('1,000 ج.م')
  })

  it('renders nothing at all when no month has money yet', () => {
    const { container } = render(
      <CollectionsChart
        points={points.map((p) => ({ ...p, amount: 0 }))}
      />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
