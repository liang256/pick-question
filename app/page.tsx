// app/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { getIdentity } from '@/lib/identity'
import IdentityPicker from '@/components/IdentityPicker'
import MainScreen from '@/components/MainScreen'
import type { User } from '@/types'

export default function Page() {
  const [identity, setIdentity] = useState<User | null | 'loading'>('loading')

  useEffect(() => {
    setIdentity(getIdentity())
  }, [])

  if (identity === 'loading') return null
  if (!identity) return <IdentityPicker onPick={user => setIdentity(user)} />
  return <MainScreen identity={identity} />
}
