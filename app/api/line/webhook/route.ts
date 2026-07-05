import crypto from 'node:crypto'
import { lineHelpText, formatQuestionReply, parseDrawCardCommand, parseAddQuestionCommand } from '@/lib/lineCommand'
import { pickLocalQuestion } from '@/lib/localQuestions'
import { addLineQuestion, pickLineQuestion } from '@/lib/supabaseQuestions'

export const runtime = 'nodejs'

interface LineTextMessageEvent {
  type: 'message'
  replyToken: string
  message: {
    type: 'text'
    text: string
  }
}

interface LineWebhookBody {
  events?: unknown[]
}

function verifyLineSignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature) return false

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('base64')

  const expected = Buffer.from(expectedSignature)
  const received = Buffer.from(signature)

  if (expected.length !== received.length) return false
  return crypto.timingSafeEqual(expected, received)
}

function isLineTextMessageEvent(event: unknown): event is LineTextMessageEvent {
  if (!event || typeof event !== 'object') return false

  const candidate = event as LineTextMessageEvent
  return (
    candidate.type === 'message' &&
    typeof candidate.replyToken === 'string' &&
    candidate.message?.type === 'text' &&
    typeof candidate.message.text === 'string'
  )
}

async function replyText(replyToken: string, text: string): Promise<void> {
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!accessToken) throw new Error('LINE_CHANNEL_ACCESS_TOKEN is not configured')

  const response = await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: 'text', text }],
    }),
  })

  if (!response.ok) {
    const details = await response.text()
    throw new Error(`LINE reply failed: ${response.status} ${details}`)
  }
}

async function buildReplyText(text: string): Promise<string> {
  const addContent = parseAddQuestionCommand(text)
  if (addContent !== null) {
    if (!addContent) return '❌ 請在「新增問題」後輸入問題內容'
    try {
      const question = await addLineQuestion(addContent)
      return `✅ 已新增問題 #${question.id}：${question.content}`
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[pick-question] addLineQuestion error:', msg)
      return '❌ 無法新增問題，請稍後再試'
    }
  }

  const command = parseDrawCardCommand(text)
  if (!command) return lineHelpText

  if (command.source === 'line') {
    try {
      const question = await pickLineQuestion()
      if (!question) return '目前沒有可抽的題目'
      return formatQuestionReply(command.label, question)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[pick-question] pickLineQuestion error:', msg)
      return '❌ 無法抽題，請稍後再試'
    }
  }

  const question = await pickLocalQuestion(command.collection)
  if (!question) return '目前沒有可抽的題目'
  return formatQuestionReply(command.label, question)
}

export async function POST(request: Request) {
  const channelSecret = process.env.LINE_CHANNEL_SECRET
  if (!channelSecret) {
    return Response.json({ error: 'LINE_CHANNEL_SECRET is not configured' }, { status: 500 })
  }

  const body = await request.text()
  const signature = request.headers.get('x-line-signature')

  if (!verifyLineSignature(body, signature, channelSecret)) {
    return Response.json({ error: 'Invalid LINE signature' }, { status: 401 })
  }

  const webhookBody = JSON.parse(body) as LineWebhookBody
  const events = webhookBody.events ?? []

  await Promise.all(
    events.filter(isLineTextMessageEvent).map(async event => {
      const reply = await buildReplyText(event.message.text)
      await replyText(event.replyToken, reply)
    })
  )

  return Response.json({ ok: true })
}
