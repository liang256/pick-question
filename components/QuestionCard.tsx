// components/QuestionCard.tsx
import { USERS } from '@/lib/identity'
import type { Question, User } from '@/types'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

interface Props {
  question: Question
  pickedBy: User
  pickedAt: string
}

export default function QuestionCard({ question, pickedBy, pickedAt }: Props) {
  const user = USERS[pickedBy]
  return (
    <div className="w-full max-w-md space-y-6">
      <span className="inline-block text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded">
        Level {question.level}
      </span>
      <p className="text-2xl font-medium leading-relaxed text-gray-900">
        {question.content}
      </p>
      <p className="text-sm text-gray-400">
        {user.emoji} picked {timeAgo(pickedAt)}
      </p>
    </div>
  )
}
