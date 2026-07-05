import { describe, expect, it } from 'vitest'
import {
  formatQuestionReply,
  lineHelpText,
  parseDrawCardCommand,
  parseAddQuestionCommand,
} from '@/lib/lineCommand'

describe('parseDrawCardCommand', () => {
  it('parses local couple draw card command', () => {
    expect(parseDrawCardCommand('抽卡 伴侶')).toEqual({
      source: 'local',
      collection: 'couple',
      label: '伴侶',
    })
  })

  it('parses local friend draw card command', () => {
    expect(parseDrawCardCommand('抽卡 朋友')).toEqual({
      source: 'local',
      collection: 'friend',
      label: '朋友',
    })
  })

  it('allows commands without a space', () => {
    expect(parseDrawCardCommand('抽卡朋友')).toEqual({
      source: 'local',
      collection: 'friend',
      label: '朋友',
    })
  })

  it('parses line-sourced draw card commands', () => {
    expect(parseDrawCardCommand('抽卡 亮寶')).toEqual({
      source: 'line',
      collection: 'liang_and_ellen',
      label: '亮寶',
    })
    expect(parseDrawCardCommand('抽卡 荺寶')).toEqual({
      source: 'line',
      collection: 'liang_and_ellen',
      label: '荺寶',
    })
  })

  it('allows line commands without a space', () => {
    expect(parseDrawCardCommand('抽卡亮寶')).toEqual({
      source: 'line',
      collection: 'liang_and_ellen',
      label: '亮寶',
    })
  })

  it('rejects unsupported text', () => {
    expect(parseDrawCardCommand('hello')).toBeNull()
    expect(lineHelpText).toContain('抽卡 亮寶')
    expect(lineHelpText).toContain('新增問題')
  })
})

describe('parseAddQuestionCommand', () => {
  it('parses add question command', () => {
    expect(parseAddQuestionCommand('新增問題 週末想去哪？')).toBe('週末想去哪？')
  })

  it('returns empty string when no content', () => {
    expect(parseAddQuestionCommand('新增問題')).toBe('')
    expect(parseAddQuestionCommand('新增問題 ')).toBe('')
  })

  it('returns null for unrelated text', () => {
    expect(parseAddQuestionCommand('抽卡 伴侶')).toBeNull()
    expect(parseAddQuestionCommand('hello')).toBeNull()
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

  it('renders LINE labels', () => {
    expect(
      formatQuestionReply('亮寶', {
        id: 1,
        content: 'Question',
        level: 0,
        collection: 'liang_and_ellen',
      })
    ).toBe('亮寶題目 ☆\n\nQuestion')
  })
})
