import type { LocalQuestion, QuestionCollection } from '@/lib/localQuestions'
import type { Question } from '@/types'

export type LocalQuestionLabel = '伴侶' | '朋友'
export type LineQuestionLabel = LocalQuestionLabel | '亮寶' | '荺寶'

export type DrawCardCommand =
  | {
      source: 'local'
      collection: QuestionCollection
      label: LocalQuestionLabel
    }
  | {
      source: 'line'
      collection: 'liang_and_ellen'
      label: '亮寶' | '荺寶'
    }

const labelToCollection: Record<LocalQuestionLabel, QuestionCollection> = {
  伴侶: 'couple',
  朋友: 'friend',
}

const drawCardPattern = /^抽卡\s*(伴侶|朋友|亮寶|荺寶)$/
const lineQuestionLabels = new Set(['亮寶', '荺寶'])
const addQuestionPattern = /^新增問題\s*/

export const lineHelpText = [
  '抽卡 伴侶',
  '抽卡 朋友',
  '抽卡 亮寶',
  '抽卡 荺寶',
  '新增問題 週末最想一起去哪裡？',
].join('\n')

export function parseDrawCardCommand(text: string): DrawCardCommand | null {
  const match = text.trim().match(drawCardPattern)
  if (!match) return null

  const label = match[1] as LineQuestionLabel
  if (lineQuestionLabels.has(label)) {
    return {
      source: 'line',
      collection: 'liang_and_ellen',
      label: label as '亮寶' | '荺寶',
    }
  }

  const localLabel = label as LocalQuestionLabel
  return {
    source: 'local',
    collection: labelToCollection[localLabel],
    label: localLabel,
  }
}

export function parseAddQuestionCommand(text: string): string | null {
  const trimmed = text.trim()
  if (!addQuestionPattern.test(trimmed)) return null
  return trimmed.replace(addQuestionPattern, '')
}

export function formatQuestionReply(
  label: LineQuestionLabel,
  question: LocalQuestion | Question
): string {
  const stars = question.level > 0 ? '★'.repeat(question.level) : '☆'
  return `${label}題目 ${stars}\n\n${question.content}`
}
