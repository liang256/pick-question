// hooks/useFilters.ts
'use client'
import { useState, useEffect } from 'react'
import type { Filters } from '@/types'

const STORAGE_KEY = 'question-chat-filters'

const DEFAULT_FILTERS: Filters = {
  collection: 'couple',
  level: null,
  skipSeen: true,
}

export function useFilters() {
  const [filters, setFiltersState] = useState<Filters>(DEFAULT_FILTERS)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        setFiltersState({ ...DEFAULT_FILTERS, ...JSON.parse(stored) })
      } catch {
        // ignore malformed stored value
      }
    }
  }, [])

  function setFilters(update: Partial<Filters>) {
    setFiltersState(prev => {
      const next = { ...prev, ...update }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }

  return { filters, setFilters }
}
