import { describe, it, expect } from 'vitest'
import { filterQuestions, pickRandom } from '@/lib/picks'
import type { Question, Filters } from '@/types'

const questions: Question[] = [
  { id: 1, content: 'Q1', level: 1, collection: 'couple' },
  { id: 2, content: 'Q2', level: 2, collection: 'couple' },
  { id: 3, content: 'Q3', level: 1, collection: 'friends' },
  { id: 4, content: 'Q4', level: 3, collection: 'couple' },
]

describe('filterQuestions', () => {
  it('filters by collection', () => {
    const result = filterQuestions(questions, { collection: 'friends', level: null, skipSeen: false }, new Set())
    expect(result).toEqual([questions[2]])
  })

  it('filters by level', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: 1, skipSeen: false }, new Set())
    expect(result).toEqual([questions[0]])
  })

  it('excludes seen ids when skipSeen is true', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: null, skipSeen: true }, new Set([1, 2]))
    expect(result).toEqual([questions[3]])
  })

  it('includes seen ids when skipSeen is false', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: null, skipSeen: false }, new Set([1, 2]))
    expect(result.length).toBe(3)
  })

  it('returns empty array when all questions filtered out', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: null, skipSeen: true }, new Set([1, 2, 4]))
    expect(result).toEqual([])
  })
})

describe('pickRandom', () => {
  it('returns null for empty array', () => {
    expect(pickRandom([])).toBeNull()
  })

  it('returns an item from the array', () => {
    const result = pickRandom(questions)
    expect(questions).toContain(result)
  })

  it('returns the only item when array has one element', () => {
    expect(pickRandom([questions[0]])).toBe(questions[0])
  })
})
