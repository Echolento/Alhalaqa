import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MonthPicker } from '@/components/dashboard/month-picker'

describe('MonthPicker', () => {
  it('renders the Arabic month label and real links for both arrows', () => {
    const { container } = render(
      <MonthPicker
        monthKey="2026-12-01"
        prevHref="/dashboard/students?month=2026-11-01"
        nextHref="/dashboard/students?month=2027-01-01"
      />,
    )
    expect(screen.getByTestId('month-label')).toHaveTextContent('ديسمبر ٢٠٢٦')
    expect(screen.getByTestId('month-prev').tagName).toBe('A')
    expect(screen.getByTestId('month-prev')).toHaveAttribute('href', '/dashboard/students?month=2026-11-01')
    expect(screen.getByTestId('month-next').tagName).toBe('A')
    expect(screen.getByTestId('month-next')).toHaveAttribute('href', '/dashboard/students?month=2027-01-01')
    // No button nested inside an anchor (invalid HTML + broken hydration).
    expect(container.querySelector('a button')).toBeNull()
  })

  it('disables the forward arrow at the current month without a link fallback', () => {
    const { container } = render(
      <MonthPicker monthKey="2027-01-01" prevHref="/dashboard?month=2026-12-01" nextHref={null} />,
    )
    const next = screen.getByTestId('month-next')
    expect(next.tagName).toBe('BUTTON')
    expect(next).toBeDisabled()
    expect(container.querySelector('a[href*="month=2027-02"]')).toBeNull()
  })
})
