// components/MainScreen.tsx
'use client'
import { useState, useEffect } from 'react'
import { fetchQuestions, fetchSeenIds, getCollections } from '@/lib/questions'
import { filterQuestions, pickRandom } from '@/lib/picks'
import { useCurrentPick } from '@/hooks/useCurrentPick'
import { useFilters } from '@/hooks/useFilters'
import { supabase } from '@/lib/supabase'
import FilterBar from '@/components/FilterBar'
import QuestionCard from '@/components/QuestionCard'
import PickButton from '@/components/PickButton'
import type { Question, User } from '@/types'

interface Props {
  identity: User
}

export default function MainScreen({ identity }: Props) {
  const [questions, setQuestions] = useState<Question[]>([])
  const [collections, setCollections] = useState<string[]>([])
  const [seenIds, setSeenIds] = useState<Set<number>>(new Set())
  const [picking, setPicking] = useState(false)
  const { filters, setFilters } = useFilters()
  const { currentPick, loading } = useCurrentPick()

  useEffect(() => {
    Promise.all([fetchQuestions(), fetchSeenIds()])
      .then(([qs, seen]) => {
        setQuestions(qs)
        setCollections(getCollections(qs))
        setSeenIds(seen)
      })
      .catch(() => {
        // questions unavailable — app stays in empty state
      })
  }, [])

  const candidates = filterQuestions(questions, filters, seenIds)
  const currentQuestion = questions.find(q => q.id === currentPick?.question_id)

  async function handlePick() {
    if (picking || candidates.length === 0) return
    setPicking(true)
    const question = pickRandom(candidates)!
    const now = new Date().toISOString()
    const { error } = await supabase.from('current_pick').upsert({
      id: 1,
      question_id: question.id,
      picked_by: identity,
      picked_at: now,
    })
    if (!error) {
      await supabase.from('history').insert({
        question_id: question.id,
        picked_by: identity,
        picked_at: now,
      })
      setSeenIds(prev => new Set([...prev, question.id]))
    }
    setPicking(false)
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <FilterBar filters={filters} setFilters={setFilters} collections={collections} />

      <div className="flex-1 flex items-center justify-center p-8">
        {loading ? (
          <p className="text-gray-300">Loading...</p>
        ) : currentQuestion ? (
          <QuestionCard
            question={currentQuestion}
            pickedBy={currentPick!.picked_by}
            pickedAt={currentPick!.picked_at}
          />
        ) : (
          <p className="text-center text-gray-300 text-lg">
            Tap the button to pick your first question ✨
          </p>
        )}
      </div>

      <div className="p-6 pb-10">
        {candidates.length === 0 ? (
          <p className="text-center text-sm text-gray-400 pb-4">
            All questions seen — uncheck &quot;Skip seen&quot; or change filters
          </p>
        ) : (
          <PickButton
            onPick={handlePick}
            loading={picking}
            hasQuestion={!!currentQuestion}
          />
        )}
      </div>
    </div>
  )
}
