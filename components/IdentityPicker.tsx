// components/IdentityPicker.tsx
'use client'
import { setIdentity, USERS } from '@/lib/identity'
import type { User } from '@/types'

interface Props {
  onPick: (user: User) => void
}

export default function IdentityPicker({ onPick }: Props) {
  function handlePick(user: User) {
    setIdentity(user)
    onPick(user)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-8 bg-white">
      <h1 className="text-2xl font-semibold text-gray-900">Who are you?</h1>
      <div className="flex flex-col gap-4 w-full max-w-xs">
        {(Object.entries(USERS) as [User, (typeof USERS)[User]][]).map(([key, user]) => (
          <button
            key={key}
            onClick={() => handlePick(key)}
            className="py-8 rounded-2xl bg-gray-100 hover:bg-gray-200 active:scale-95 transition-all flex flex-col items-center gap-2"
          >
            <span className="text-5xl">{user.emoji}</span>
            <span className="text-lg font-medium text-gray-700">{user.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
