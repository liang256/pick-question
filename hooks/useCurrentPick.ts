// hooks/useCurrentPick.ts
'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { CurrentPick } from '@/types'

export function useCurrentPick() {
  const [currentPick, setCurrentPick] = useState<CurrentPick | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('current_pick')
      .select('*')
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error) setCurrentPick(data as CurrentPick | null)
        setLoading(false)
      })

    const channel = supabase
      .channel('current_pick')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'current_pick', filter: 'id=eq.1' },
        payload => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            setCurrentPick(payload.new as CurrentPick)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return { currentPick, loading }
}
