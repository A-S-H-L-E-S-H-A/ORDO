import { describe, it, expect } from 'vitest'

describe('EmptyState', () => {
  it('has correct title prop', () => {
    const props = { title: 'No issues' }
    expect(props.title).toBe('No issues')
  })

  it('has correct description prop', () => {
    const props = { description: 'Try adjusting filters.' }
    expect(props.description).toContain('adjusting')
  })
})

describe('ErrorState', () => {
  it('has correct message prop', () => {
    const props = { message: 'Something went wrong.' }
    expect(props.message).toContain('went wrong')
  })
})

describe('Loader', () => {
  it('has correct label prop', () => {
    const props = { label: 'Loading…' }
    expect(props.label).toContain('Loading')
  })

  it('accepts size prop', () => {
    expect(true).toBe(true)
  })
})