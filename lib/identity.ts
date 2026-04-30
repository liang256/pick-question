import type { User } from '@/types'

const STORAGE_KEY = 'question-chat-user'

export function getIdentity(): User | null {
  if (typeof window === 'undefined') return null
  return (localStorage.getItem(STORAGE_KEY) as User) ?? null
}

export function setIdentity(user: User): void {
  localStorage.setItem(STORAGE_KEY, user)
}

export const USERS = {
  kani: { emoji: '🦀', label: 'Kani' },
  ellen: { emoji: '🐱', label: 'Ellen' },
} as const satisfies Record<User, { emoji: string; label: string }>
