import { describe, expect, it } from 'vitest'
import { getQuestionsByCollection, pickLocalQuestion } from '@/lib/localQuestions'

describe('local question datasets', () => {
  it('loads couple questions from local json', async () => {
    const questions = await getQuestionsByCollection('couple')

    expect(questions.length).toBeGreaterThan(0)
    expect(questions.every(question => question.collection === 'couple')).toBe(true)
  })

  it('loads friend questions from local json', async () => {
    const questions = await getQuestionsByCollection('friend')

    expect(questions.length).toBeGreaterThan(0)
    expect(questions.every(question => question.collection === 'friend')).toBe(true)
  })

  it('picks from the requested dataset', async () => {
    const question = await pickLocalQuestion('friend')

    expect(question?.collection).toBe('friend')
  })
})
