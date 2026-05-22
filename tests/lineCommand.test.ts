import { describe, expect, it } from 'vitest'
import {
  formatQuestionReply,
  lineHelpText,
  parseDrawCardCommand,
} from '@/lib/lineCommand'

describe('parseDrawCardCommand', () => {
  it('parses couple draw card commands', () => {
    expect(parseDrawCardCommand('抽卡 伴侶')).toEqual({
      collection: 'couple',
      label: '伴侶',
    })
  })

  it('parses friend draw card commands', () => {
    expect(parseDrawCardCommand('抽卡 朋友')).toEqual({
      collection: 'friend',
      label: '朋友',
    })
  })

  it('allows commands without a space', () => {
    expect(parseDrawCardCommand('抽卡朋友')).toEqual({
      collection: 'friend',
      label: '朋友',
    })
  })

  it('rejects unsupported text', () => {
    expect(parseDrawCardCommand('hello')).toBeNull()
    expect(lineHelpText).toBe('請輸入：抽卡 伴侶 或 抽卡 朋友')
  })
})

describe('formatQuestionReply', () => {
  it('renders level as stars', () => {
    expect(
      formatQuestionReply('伴侶', {
        id: 1,
        content: 'Question',
        level: 3,
        collection: 'couple',
      })
    ).toBe('伴侶題目 ★★★\n\nQuestion')
  })

  it('renders zero-star cards with an outlined star', () => {
    expect(
      formatQuestionReply('朋友', {
        id: 1,
        content: 'Activity',
        level: 0,
        collection: 'friend',
      })
    ).toBe('朋友題目 ☆\n\nActivity')
  })
})
