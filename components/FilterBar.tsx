// components/FilterBar.tsx
'use client'
import type { Filters } from '@/types'

interface Props {
  filters: Filters
  setFilters: (update: Partial<Filters>) => void
  collections: string[]
}

const LEVELS = [null, 1, 2, 3, 4] as const

export default function FilterBar({ filters, setFilters, collections }: Props) {
  return (
    <div className="px-4 py-3 border-b border-gray-100 space-y-3 bg-white">
      <div className="flex gap-2 flex-wrap">
        {collections.map(c => (
          <button
            key={c}
            onClick={() => setFilters({ collection: c })}
            className={`px-3 py-1 rounded-full text-sm capitalize transition-colors ${
              filters.collection === c
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {LEVELS.map(level => (
          <button
            key={level ?? 'all'}
            onClick={() => setFilters({ level: level ?? null })}
            className={`px-3 py-1 rounded-full text-sm transition-colors ${
              filters.level === (level ?? null)
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {level === null ? 'All' : level}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-500 select-none">
        <input
          type="checkbox"
          checked={filters.skipSeen}
          onChange={e => setFilters({ skipSeen: e.target.checked })}
          className="rounded accent-gray-900"
        />
        Skip seen questions
      </label>
    </div>
  )
}
