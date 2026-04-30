import type { Question, Filters } from '@/types'

export function filterQuestions(
  questions: Question[],
  filters: Filters,
  seenIds: Set<number>
): Question[] {
  return questions.filter(q => {
    if (q.collection !== filters.collection) return false
    if (filters.level !== null && q.level !== filters.level) return false
    if (filters.skipSeen && seenIds.has(q.id)) return false
    return true
  })
}

export function pickRandom(questions: Question[]): Question | null {
  if (questions.length === 0) return null
  return questions[Math.floor(Math.random() * questions.length)]
}
