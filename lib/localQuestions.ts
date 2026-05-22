import { readFile } from 'node:fs/promises'
import path from 'node:path'

export type QuestionCollection = 'couple' | 'friend'

export interface LocalQuestion {
  id: number
  content: string
  level: number
  collection: QuestionCollection
}

const questionFiles: Record<QuestionCollection, string> = {
  couple: 'questions.couple.json',
  friend: 'questions.friend.json',
}

const cache = new Map<QuestionCollection, LocalQuestion[]>()

export async function getQuestionsByCollection(
  collection: QuestionCollection
): Promise<LocalQuestion[]> {
  const cached = cache.get(collection)
  if (cached) return cached

  const filePath = path.join(process.cwd(), 'data', questionFiles[collection])
  const file = await readFile(filePath, 'utf8')
  const questions = JSON.parse(file) as LocalQuestion[]

  cache.set(collection, questions)
  return questions
}

export async function pickLocalQuestion(
  collection: QuestionCollection
): Promise<LocalQuestion | null> {
  const questions = await getQuestionsByCollection(collection)
  if (questions.length === 0) return null

  return questions[Math.floor(Math.random() * questions.length)]
}
