import type { LocalQuestion, QuestionCollection } from '@/lib/localQuestions'

export type LineQuestionLabel = '伴侶' | '朋友'

export interface DrawCardCommand {
  collection: QuestionCollection
  label: LineQuestionLabel
}

const labelToCollection: Record<LineQuestionLabel, QuestionCollection> = {
  伴侶: 'couple',
  朋友: 'friend',
}

const drawCardPattern = /^抽卡\s*(伴侶|朋友)$/

export const lineHelpText = '請輸入：抽卡 伴侶 或 抽卡 朋友'

export function parseDrawCardCommand(text: string): DrawCardCommand | null {
  const match = text.trim().match(drawCardPattern)
  if (!match) return null

  const label = match[1] as LineQuestionLabel
  return {
    collection: labelToCollection[label],
    label,
  }
}

export function formatQuestionReply(
  label: LineQuestionLabel,
  question: LocalQuestion
): string {
  const stars = question.level > 0 ? '★'.repeat(question.level) : '☆'

  return `${label}題目 ${stars}\n\n${question.content}`
}
