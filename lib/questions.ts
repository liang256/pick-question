// lib/questions.ts
import { supabase } from '@/lib/supabase'
import type { Question } from '@/types'

let cache: Question[] | null = null

export async function fetchQuestions(): Promise<Question[]> {
  if (cache) return cache
  const { data, error } = await supabase
    .from('questions')
    .select('id, content, level, collection')
    .order('id')
  if (error) throw error
  cache = data as Question[]
  return cache
}

export async function fetchSeenIds(): Promise<Set<number>> {
  const { data, error } = await supabase
    .from('history')
    .select('question_id')
  if (error) throw error
  return new Set((data ?? []).map((r: { question_id: number }) => r.question_id))
}

export function getCollections(questions: Question[]): string[] {
  return [...new Set(questions.map(q => q.collection))].sort()
}
