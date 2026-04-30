# Question Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first Next.js app where 🦀 Kani and 🐱 Ellen randomly pick shared questions with real-time sync via Supabase Realtime.

**Architecture:** Next.js App Router deployed to Vercel. A single `current_pick` row in Supabase is subscribed to via Realtime WebSocket so both devices update instantly when either user taps "Pick". Questions are fetched from Supabase on load. Filters (collection, level, skip seen) are per-device in `localStorage`.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, @supabase/supabase-js, Vitest

---

## File Map

| File | Responsibility |
|---|---|
| `types/index.ts` | Shared TypeScript types |
| `lib/supabase.ts` | Supabase client singleton |
| `lib/identity.ts` | localStorage identity read/write + user metadata |
| `lib/picks.ts` | Pure functions: filter questions, pick random |
| `lib/questions.ts` | Fetch questions + seen ids from Supabase, in-memory cache |
| `hooks/useFilters.ts` | Filter state synced to localStorage |
| `hooks/useCurrentPick.ts` | Supabase Realtime subscription to current_pick |
| `components/IdentityPicker.tsx` | First-open user selection screen |
| `components/FilterBar.tsx` | Collection tabs + level chips + skip seen checkbox |
| `components/QuestionCard.tsx` | Displays current question with attribution |
| `components/PickButton.tsx` | The big "Pick a Question" button |
| `components/MainScreen.tsx` | Orchestrates all state + pick action |
| `app/page.tsx` | Identity gate → MainScreen |
| `app/layout.tsx` | Root layout with viewport meta |
| `tests/picks.test.ts` | Unit tests for pick logic |
| `tests/identity.test.ts` | Unit tests for identity helpers |
| `vitest.config.ts` | Vitest config with path alias + jsdom |

---

## Task 1: Supabase Migration

**Run each SQL block in the Supabase Dashboard → SQL Editor.**

- [ ] **Step 1: Rename table and add collection column**

```sql
ALTER TABLE couple_questions RENAME TO questions;
ALTER TABLE questions ADD COLUMN collection text NOT NULL DEFAULT 'couple';
```

- [ ] **Step 2: Create current_pick table**

```sql
CREATE TABLE current_pick (
  id int PRIMARY KEY DEFAULT 1,
  question_id int NOT NULL REFERENCES questions(id),
  picked_by text NOT NULL CHECK (picked_by IN ('kani', 'ellen')),
  picked_at timestamptz NOT NULL DEFAULT now()
);
```

- [ ] **Step 3: Create history table**

```sql
CREATE TABLE history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  question_id int NOT NULL REFERENCES questions(id),
  picked_by text NOT NULL CHECK (picked_by IN ('kani', 'ellen')),
  picked_at timestamptz NOT NULL DEFAULT now()
);
```

- [ ] **Step 4: Enable Row Level Security with open policies**

```sql
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read" ON questions FOR SELECT USING (true);

ALTER TABLE current_pick ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_all" ON current_pick FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_all" ON history FOR ALL USING (true) WITH CHECK (true);
```

- [ ] **Step 5: Enable Realtime on current_pick**

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE current_pick;
```

- [ ] **Step 6: Verify**

In the SQL Editor, run:
```sql
SELECT table_name FROM information_schema.tables WHERE table_name IN ('questions','current_pick','history');
SELECT column_name FROM information_schema.columns WHERE table_name = 'questions';
```

Expected: 3 tables; `questions` has columns `id`, `content`, `level`, `collection`.

---

## Task 2: Project Scaffold

- [ ] **Step 1: Scaffold Next.js in the existing directory**

```bash
cd /Users/kani/projects/question-chat
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
```

When prompted about existing files, confirm to proceed.

- [ ] **Step 2: Install Supabase client**

```bash
npm install @supabase/supabase-js
```

- [ ] **Step 3: Install Vitest and testing dependencies**

```bash
npm install -D vitest @vitejs/plugin-react jsdom
```

- [ ] **Step 4: Add test script to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 6: Create .env.local**

```bash
touch .env.local
```

Add your Supabase credentials (find them in Supabase Dashboard → Settings → API):
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

- [ ] **Step 7: Create directory structure**

```bash
mkdir -p components hooks lib types tests
```

- [ ] **Step 8: Verify scaffold**

```bash
npm run dev
```

Expected: Next.js dev server running at http://localhost:3000. Stop with Ctrl+C.

---

## Task 3: TypeScript Types

**Files:**
- Create: `types/index.ts`

- [ ] **Step 1: Write types**

```typescript
export type User = 'kani' | 'ellen'

export interface Question {
  id: number
  content: string
  level: 1 | 2 | 3 | 4
  collection: string
}

export interface CurrentPick {
  id: number
  question_id: number
  picked_by: User
  picked_at: string
}

export interface Filters {
  collection: string
  level: number | null
  skipSeen: boolean
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

---

## Task 4: Supabase Client

**Files:**
- Create: `lib/supabase.ts`

- [ ] **Step 1: Write client**

```typescript
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

- [ ] **Step 2: Commit**

```bash
git add types/index.ts lib/supabase.ts vitest.config.ts .env.local package.json
git commit -m "feat: scaffold project with types and supabase client"
```

---

## Task 5: Pick Logic (TDD)

**Files:**
- Create: `lib/picks.ts`
- Create: `tests/picks.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// tests/picks.test.ts
import { describe, it, expect } from 'vitest'
import { filterQuestions, pickRandom } from '@/lib/picks'
import type { Question, Filters } from '@/types'

const questions: Question[] = [
  { id: 1, content: 'Q1', level: 1, collection: 'couple' },
  { id: 2, content: 'Q2', level: 2, collection: 'couple' },
  { id: 3, content: 'Q3', level: 1, collection: 'friends' },
  { id: 4, content: 'Q4', level: 3, collection: 'couple' },
]

describe('filterQuestions', () => {
  it('filters by collection', () => {
    const result = filterQuestions(questions, { collection: 'friends', level: null, skipSeen: false }, new Set())
    expect(result).toEqual([questions[2]])
  })

  it('filters by level', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: 1, skipSeen: false }, new Set())
    expect(result).toEqual([questions[0]])
  })

  it('excludes seen ids when skipSeen is true', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: null, skipSeen: true }, new Set([1, 2]))
    expect(result).toEqual([questions[3]])
  })

  it('includes seen ids when skipSeen is false', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: null, skipSeen: false }, new Set([1, 2]))
    expect(result.length).toBe(3)
  })

  it('returns empty array when all questions filtered out', () => {
    const result = filterQuestions(questions, { collection: 'couple', level: null, skipSeen: true }, new Set([1, 2, 4]))
    expect(result).toEqual([])
  })
})

describe('pickRandom', () => {
  it('returns null for empty array', () => {
    expect(pickRandom([])).toBeNull()
  })

  it('returns an item from the array', () => {
    const result = pickRandom(questions)
    expect(questions).toContain(result)
  })

  it('returns the only item when array has one element', () => {
    expect(pickRandom([questions[0]])).toBe(questions[0])
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test
```

Expected: FAIL — `Cannot find module '@/lib/picks'`

- [ ] **Step 3: Implement picks.ts**

```typescript
// lib/picks.ts
import type { Question, Filters } from '@/types'

export function filterQuestions(
  questions: Question[],
  filters: Filters,
  seenIds: Set<number>
): Question[] {
  return questions.filter(q => {
    if (q.collection !== filters.collection) return false
    if (filters.level !== null && q.level !== filters.level) return false
    if (filters.skipSeen && seenIds.has(q.id)) return false
    return true
  })
}

export function pickRandom(questions: Question[]): Question | null {
  if (questions.length === 0) return null
  return questions[Math.floor(Math.random() * questions.length)]
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test
```

Expected: all 8 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/picks.ts tests/picks.test.ts
git commit -m "feat: add pick logic with tests"
```

---

## Task 6: Identity Helpers (TDD)

**Files:**
- Create: `lib/identity.ts`
- Create: `tests/identity.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// tests/identity.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { getIdentity, setIdentity } from '@/lib/identity'

describe('identity', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns null when no identity set', () => {
    expect(getIdentity()).toBeNull()
  })

  it('returns kani after setting', () => {
    setIdentity('kani')
    expect(getIdentity()).toBe('kani')
  })

  it('returns ellen after setting', () => {
    setIdentity('ellen')
    expect(getIdentity()).toBe('ellen')
  })

  it('overwrites previous identity', () => {
    setIdentity('kani')
    setIdentity('ellen')
    expect(getIdentity()).toBe('ellen')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test
```

Expected: FAIL — `Cannot find module '@/lib/identity'`

- [ ] **Step 3: Implement identity.ts**

```typescript
// lib/identity.ts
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
```

- [ ] **Step 4: Run tests to verify all pass**

```bash
npm test
```

Expected: all 12 tests PASS (8 from picks + 4 from identity).

- [ ] **Step 5: Commit**

```bash
git add lib/identity.ts tests/identity.test.ts
git commit -m "feat: add identity helpers with tests"
```

---

## Task 7: Questions Fetch

**Files:**
- Create: `lib/questions.ts`

- [ ] **Step 1: Write questions.ts**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add lib/questions.ts
git commit -m "feat: add questions fetch with in-memory cache"
```

---

## Task 8: Filter Hook

**Files:**
- Create: `hooks/useFilters.ts`

- [ ] **Step 1: Write useFilters.ts**

```typescript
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
        setFiltersState(JSON.parse(stored))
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
```

- [ ] **Step 2: Commit**

```bash
git add hooks/useFilters.ts
git commit -m "feat: add filter hook with localStorage persistence"
```

---

## Task 9: Realtime Hook

**Files:**
- Create: `hooks/useCurrentPick.ts`

- [ ] **Step 1: Write useCurrentPick.ts**

```typescript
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
      .then(({ data }) => {
        setCurrentPick(data as CurrentPick | null)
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
```

- [ ] **Step 2: Commit**

```bash
git add hooks/useCurrentPick.ts
git commit -m "feat: add realtime hook for current_pick"
```

---

## Task 10: IdentityPicker Component

**Files:**
- Create: `components/IdentityPicker.tsx`

- [ ] **Step 1: Write IdentityPicker.tsx**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/IdentityPicker.tsx
git commit -m "feat: add identity picker component"
```

---

## Task 11: FilterBar Component

**Files:**
- Create: `components/FilterBar.tsx`

- [ ] **Step 1: Write FilterBar.tsx**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/FilterBar.tsx
git commit -m "feat: add filter bar component"
```

---

## Task 12: QuestionCard Component

**Files:**
- Create: `components/QuestionCard.tsx`

- [ ] **Step 1: Write QuestionCard.tsx**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/QuestionCard.tsx
git commit -m "feat: add question card component"
```

---

## Task 13: PickButton Component

**Files:**
- Create: `components/PickButton.tsx`

- [ ] **Step 1: Write PickButton.tsx**

```typescript
// components/PickButton.tsx
interface Props {
  onPick: () => void
  loading: boolean
  hasQuestion: boolean
}

export default function PickButton({ onPick, loading, hasQuestion }: Props) {
  return (
    <button
      onClick={onPick}
      disabled={loading}
      className="w-full py-4 rounded-2xl bg-gray-900 text-white text-lg font-medium disabled:opacity-40 active:scale-95 transition-transform"
    >
      {loading ? '...' : hasQuestion ? 'Pick Another' : 'Pick a Question'}
    </button>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/PickButton.tsx
git commit -m "feat: add pick button component"
```

---

## Task 14: MainScreen + Page Wiring

**Files:**
- Create: `components/MainScreen.tsx`
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Write MainScreen.tsx**

```typescript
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
    Promise.all([fetchQuestions(), fetchSeenIds()]).then(([qs, seen]) => {
      setQuestions(qs)
      setCollections(getCollections(qs))
      setSeenIds(seen)
    })
  }, [])

  const candidates = filterQuestions(questions, filters, seenIds)
  const currentQuestion = questions.find(q => q.id === currentPick?.question_id)

  async function handlePick() {
    if (picking || candidates.length === 0) return
    setPicking(true)
    const question = pickRandom(candidates)!
    const now = new Date().toISOString()
    await supabase.from('current_pick').upsert({
      id: 1,
      question_id: question.id,
      picked_by: identity,
      picked_at: now,
    })
    await supabase.from('history').insert({
      question_id: question.id,
      picked_by: identity,
      picked_at: now,
    })
    setSeenIds(prev => new Set([...prev, question.id]))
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
            All questions seen — uncheck "Skip seen" or change filters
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
```

- [ ] **Step 2: Replace app/page.tsx**

```typescript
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
```

- [ ] **Step 3: Update app/layout.tsx**

Replace the generated `app/layout.tsx` with:

```typescript
// app/layout.tsx
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Question Chat',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
```

- [ ] **Step 4: Run dev server and manually test**

```bash
npm run dev
```

Open http://localhost:3000 on mobile or with browser DevTools set to mobile viewport.

Verify:
- Identity picker shows on first load
- Picking identity shows the main screen
- Filter bar shows collection + level chips + skip seen checkbox
- "Pick a Question" button is visible
- Tapping the button shows a question
- Refreshing the page restores identity (localStorage)
- Changing level filter and picking again gives questions from that level

- [ ] **Step 5: Test real-time sync**

Open http://localhost:3000 in two browser tabs, pick different identities. Tap "Pick Another" in one tab and verify the other tab updates within ~1 second.

- [ ] **Step 6: Commit**

```bash
git add components/MainScreen.tsx app/page.tsx app/layout.tsx
git commit -m "feat: wire up main screen with realtime sync"
```

---

## Task 15: Deploy to Vercel

- [ ] **Step 1: Push to GitHub**

Create a new GitHub repo and push:
```bash
git remote add origin https://github.com/YOUR_USERNAME/question-chat.git
git push -u origin main
```

- [ ] **Step 2: Deploy on Vercel**

1. Go to vercel.com → New Project → import the GitHub repo
2. Framework preset: Next.js (auto-detected)
3. Under "Environment Variables", add:
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anon key
4. Click Deploy

- [ ] **Step 3: Verify production**

Open the Vercel URL on your phone and Ellen's phone. Pick a question on one device, verify it appears on the other within ~1 second.

- [ ] **Step 4: Add Vercel URL to .env.local comment (documentation only)**

In `.env.local`, add a comment line:
```
# Production: https://your-app.vercel.app
```

- [ ] **Step 5: Final commit**

```bash
git add .env.local
git commit -m "docs: note production url"
git push
```
