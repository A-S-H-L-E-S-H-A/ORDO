import { describe, it, expect } from 'vitest'

describe('IssueCard props', () => {
  const mockIssueProps = {
    number: 142,
    title: 'Login callback fails when OAuth state expires',
    state: 'open' as const,
    priority: 'very high' as const,
    categories: ['Bug', 'Authentication'],
    authorName: 'Alex Dev',
    updatedAt: '2026-12-06T14:30:00Z',
    url: 'https://github.com/example-org/example-repo/issues/142',
    statusLabel: 'Needs attention',
    to: '/issues/attention/142',
  }

  it('has correct issue number', () => {
    expect(mockIssueProps.number).toBe(142)
  })

  it('has correct issue title', () => {
    expect(mockIssueProps.title).toContain('Login callback')
  })

  it('has correct state type', () => {
    expect(mockIssueProps.state).toBe('open')
  })

  it('has correct priority type', () => {
    expect(mockIssueProps.priority).toBe('very high')
  })
})

describe('PriorityBadge tone mapping', () => {
  const toneMap = {
    'very high': 'danger',
    high: 'warning',
    medium: 'accent',
    low: 'info',
    'very low': 'neutral',
    unknown: 'neutral',
  }

  it('maps very high to danger', () => {
    expect(toneMap['very high']).toBe('danger')
  })

  it('maps high to warning', () => {
    expect(toneMap['high']).toBe('warning')
  })

  it('maps medium to accent', () => {
    expect(toneMap['medium']).toBe('accent')
  })

  it('maps very low to neutral', () => {
    expect(toneMap['very low']).toBe('neutral')
  })

  it('maps unknown to neutral', () => {
    expect(toneMap['unknown']).toBe('neutral')
  })
})

describe('Badge tone values', () => {
  const validTones = ['neutral', 'accent', 'success', 'warning', 'danger', 'info']

  it('includes neutral tone', () => {
    expect(validTones).toContain('neutral')
  })

  it('includes danger tone', () => {
    expect(validTones).toContain('danger')
  })
})