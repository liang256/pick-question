import { supabaseServer } from '@/lib/supabaseServer'
import type { Question } from '@/types'

export const LINE_QUESTION_COLLECTION = 'liang_and_ellen'
export const LINE_QUESTION_LEVEL = 0

export async function pickLineQuestion(): Promise<Question | null> {
  const { data, error } = await supabaseServer
    .from('questions')
    .select('id, content, level, collection')
    .eq('collection', LINE_QUESTION_COLLECTION)

  if (error) throw error
  const questions = (data ?? []) as Question[]
  if (questions.length === 0) return null
  return questions[Math.floor(Math.random() * questions.length)]
}

export async function addLineQuestion(content: string): Promise<Question> {
  const payload = {
    content,
    level: LINE_QUESTION_LEVEL,
    collection: LINE_QUESTION_COLLECTION,
  }
  const result = await insertQuestion(payload)

  if (!result.error) return result.data as Question
  if (isLevelZeroConstraintError(result.error)) {
    const retry = await insertQuestion({ ...payload, level: 1 })
    if (retry.error) throw retry.error
    return retry.data as Question
  }
  if (!isMissingIdDefaultError(result.error)) throw result.error

  const id = await getNextQuestionId()
  const retry = await insertQuestion({ id, ...payload })

  if (isLevelZeroConstraintError(retry.error)) {
    const levelRetry = await insertQuestion({ id, ...payload, level: 1 })
    if (levelRetry.error) throw levelRetry.error
    return levelRetry.data as Question
  }
  if (retry.error) throw retry.error
  return retry.data as Question
}

async function insertQuestion(payload: {
  id?: number
  content: string
  level: number
  collection: string
}) {
  const { data, error } = await supabaseServer
    .from('questions')
    .insert(payload)
    .select('id, content, level, collection')
    .single()

  return { data, error }
}

async function getNextQuestionId(): Promise<number> {
  const { data, error } = await supabaseServer
    .from('questions')
    .select('id')
    .order('id', { ascending: false })
    .limit(1)

  if (error) throw error
  const maxId = data?.[0]?.id
  return typeof maxId === 'number' ? maxId + 1 : 1
}

function isMissingIdDefaultError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const maybeError = error as { code?: unknown; message?: unknown }
  return (
    maybeError.code === '23502' &&
    typeof maybeError.message === 'string' &&
    maybeError.message.includes('null value in column "id"')
  )
}

function isLevelZeroConstraintError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const maybeError = error as { code?: unknown; message?: unknown }
  return (
    maybeError.code === '23514' &&
    typeof maybeError.message === 'string' &&
    maybeError.message.includes('questions_level_check')
  )
}
