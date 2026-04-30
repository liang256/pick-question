# Question Chat — Design Spec
_2026-04-30_

## Overview

A mobile-first React app for two users (Kani in Canada, Ellen in Taiwan) to pick relationship/friendship questions together and see the same question in real time.

---

## Users & Identity

- Two users: **🦀 Kani** and **🐱 Ellen**
- On first open, a full-screen identity picker asks "Who are you?" with two large buttons
- Choice is saved to `localStorage` — no login, no re-prompt on return visits
- Identity is used to attribute picks ("Picked by 🦀 · 2 min ago")

---

## Architecture

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Deployment | Vercel |
| Database | Supabase |
| Real-time | Supabase Realtime (WebSocket) |
| Questions | Fetched from Supabase on load, cached in memory |

---

## Database Schema

### `questions`
Renamed from `couple_questions`. All future question sets live here.

| column | type | notes |
|---|---|---|
| id | int | primary key |
| content | text | question text |
| level | int | 1–4, depth indicator |
| collection | text | e.g. `'couple'`, `'friends'` |

Migration: rename table, add `collection` column, backfill existing rows with `collection = 'couple'`.

### `current_pick`
Single row. Holds the currently displayed question for both users.

| column | type | notes |
|---|---|---|
| id | int | always 1 |
| question_id | int | FK → questions.id |
| picked_by | text | `'kani'` or `'ellen'` |
| picked_at | timestamptz | |

### `history`
Append-only log of all picks. Used for "skip seen questions".

| column | type | notes |
|---|---|---|
| id | int | primary key |
| question_id | int | FK → questions.id |
| picked_by | text | `'kani'` or `'ellen'` |
| picked_at | timestamptz | |

---

## Real-time Sync

- Both devices subscribe to Supabase Realtime on `current_pick` (row-level, table broadcast)
- When a user taps "Pick a Question":
  1. Build candidate pool: filter `questions` by selected collection + level(s)
  2. If "skip seen" is checked, exclude `question_id`s present in `history`
  3. Pick one at random from the pool
  4. Upsert `current_pick` (single row, id = 1) with new `question_id`, `picked_by`, `picked_at`
  5. Insert a row into `history`
- The other device receives the Realtime event and re-renders with the new question instantly
- **Empty pool edge case:** if all questions in the filtered pool have been seen, show a message ("You've seen all questions in this set — uncheck 'Skip seen' or change the filter") and disable the button

---

## Filters (per-device, localStorage)

| filter | options | default |
|---|---|---|
| Collection | All available collections (fetched from DB) | `couple` |
| Level | All · 1 · 2 · 3 · 4 | `All` |
| Skip seen questions | checkbox | ✅ checked |

Filters are not synced. Each device maintains its own filter state independently.

---

## UI

### Screen 1 — Identity Picker (first open only)
- Full screen, centered
- "Who are you?" heading
- Two large buttons: **🦀 Kani** / **🐱 Ellen**
- Saves to `localStorage`, navigates to main screen

### Screen 2 — Main Screen
**Top bar:**
- Collection selector (pill/tabs)
- Level chips: All · 1 · 2 · 3 · 4
- "Skip seen" checkbox

**Center — Question area:**
- _Empty state:_ shown when `current_pick` has no row yet (very first session ever) — friendly prompt to tap the button
- _Question shown:_ large question text, level badge, "Picked by 🦀 · X min ago" attribution

**Bottom:**
- Big "Pick a Question" / "Pick Another" button

### Loading states
- Brief spinner on the button while writing to Supabase
- Optimistic UI: show the new question immediately, spinner only if write fails

---

## Out of Scope (this version)
- Notes on picked questions (history row exists to support this later)
- Push notifications
- Question management UI
- Any form of authentication beyond localStorage identity
