import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

interface RateLimitResult {
  allowed: boolean
  remainingMinutes?: number
}

interface LimiterConfig {
  prefix: string
  maxAttempts: number
  windowSeconds: number
}

const hasUpstashEnv =
  Boolean(process.env.UPSTASH_REDIS_REST_URL) &&
  Boolean(process.env.UPSTASH_REDIS_REST_TOKEN)

const redisClient = hasUpstashEnv
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null

// In-memory fallback for local development when Upstash Redis env vars are absent
const memoryStore = new Map<string, { attempts: number; lockUntil: number }>()

/**
 * Creates a distributed rate limiter backed by Upstash Redis in production,
 * with an automatic in-memory fallback when Upstash env vars are not set.
 */
function createLockoutLimiter({ prefix, maxAttempts, windowSeconds }: LimiterConfig) {
  const ratelimit = redisClient
    ? new Ratelimit({
        redis: redisClient,
        limiter: Ratelimit.fixedWindow(maxAttempts, `${windowSeconds} s`),
        prefix,
        analytics: false,
      })
    : null

  return {
    async check(key: string): Promise<RateLimitResult> {
      if (ratelimit) {
        try {
          const { remaining, reset } = await ratelimit.getRemaining(key)
          if (remaining <= 0) {
            const remainingMs = Math.max(0, reset - Date.now())
            return {
              allowed: false,
              remainingMinutes: Math.max(1, Math.ceil(remainingMs / 60000)),
            }
          }
          return { allowed: true }
        } catch (err) {
          console.error(`[RateLimit:${prefix}] Upstash check failed, falling back to memory:`, err)
        }
      }

      const now = Date.now()
      const memKey = `${prefix}:${key}`
      const record = memoryStore.get(memKey)
      if (!record) return { allowed: true }

      if (record.lockUntil > now) {
        return {
          allowed: false,
          remainingMinutes: Math.max(1, Math.ceil((record.lockUntil - now) / 60000)),
        }
      }

      if (record.lockUntil > 0 && record.lockUntil <= now) {
        memoryStore.delete(memKey)
      }
      return { allowed: true }
    },

    async recordFailure(key: string): Promise<void> {
      if (ratelimit) {
        try {
          await ratelimit.limit(key)
          return
        } catch (err) {
          console.error(`[RateLimit:${prefix}] Upstash recordFailure failed, falling back to memory:`, err)
        }
      }

      const now = Date.now()
      const memKey = `${prefix}:${key}`
      const record = memoryStore.get(memKey) || { attempts: 0, lockUntil: 0 }
      record.attempts += 1
      if (record.attempts >= maxAttempts) {
        record.lockUntil = now + windowSeconds * 1000
        record.attempts = 0
      }
      memoryStore.set(memKey, record)
    },

    async clear(key: string): Promise<void> {
      if (ratelimit) {
        try {
          await ratelimit.resetUsedTokens(key)
          return
        } catch (err) {
          console.error(`[RateLimit:${prefix}] Upstash clear failed, falling back to memory:`, err)
        }
      }

      memoryStore.delete(`${prefix}:${key}`)
    },
  }
}

export const loginRateLimiter = createLockoutLimiter({
  prefix: 'rl:login',
  maxAttempts: 5,
  windowSeconds: 15 * 60, // 15 minutes
})

export const pinRateLimiter = createLockoutLimiter({
  prefix: 'rl:pin',
  maxAttempts: 5,
  windowSeconds: 5 * 60, // 5 minutes
})
