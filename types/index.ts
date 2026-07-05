export type User = 'kani' | 'ellen'

export interface Question {
  id: number
  content: string
  level: 0 | 1 | 2 | 3 | 4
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
