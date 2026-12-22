import Groq from 'groq-sdk'

// ─── Active model ──────────────────────────────────────────────────────────────
// llama-3.3-70b-versatile and llama-4 preview models were decommissioned by Groq.
// Use verified available model: qwen/qwen3.8-27b
export const GROQ_MODEL = 'qwen/qwen3.8-27b'

// Load all available Groq API keys from env
const keys = [
  process.env.GROQ_API_KEY,
  process.env.GROQ_API_KEY_2,
  process.env.GROQ_API_KEY_3,
].filter(Boolean)

let nextKeyIndex = 0

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function getRetryDelayMs(error, round) {
  const retryAfter = error?.headers?.get?.('retry-after') ?? error?.headers?.['retry-after']
  const parsedSeconds = Number(retryAfter)
  if (Number.isFinite(parsedSeconds) && parsedSeconds > 0) {
    return Math.min(Math.ceil(parsedSeconds * 1000), 6000)
  }
  return Math.min(1500 * (round + 1), 5000)
}

/**
 * Wrapper for Groq chat completions that round-robins across configured API keys
 * and retries with short backoff on rate limit (429) errors.
 */
export async function createChatCompletion(options) {
  if (keys.length === 0) {
    throw new Error('No GROQ_API_KEY found in environment variables.')
  }

  const MAX_ROUNDS = 3
  const startIndex = nextKeyIndex
  nextKeyIndex = (nextKeyIndex + 1) % keys.length

  for (let round = 0; round < MAX_ROUNDS; round++) {
    let lastRateLimitError = null

    for (let offset = 0; offset < keys.length; offset++) {
      const keyIndex = (startIndex + offset) % keys.length
      try {
        const groq = new Groq({ apiKey: keys[keyIndex] })
        return await groq.chat.completions.create(options)
      } catch (error) {
        if (error?.status === 429 || error?.code === 'rate_limit_exceeded') {
          lastRateLimitError = error
          console.warn(`[Groq] Rate limit hit on key index ${keyIndex} (round ${round + 1}/${MAX_ROUNDS}). Switching keys...`)
        } else {
          throw error
        }
      }
    }

    if (round < MAX_ROUNDS - 1) {
      const waitMs = getRetryDelayMs(lastRateLimitError, round)
      await sleep(waitMs)
    }
  }

  throw new Error('All Groq API keys have exhausted their rate limits. Please wait and try again later.')
}
