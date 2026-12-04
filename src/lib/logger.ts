import { Logtail } from '@logtail/node'
import * as Sentry from '@sentry/nextjs'

const logtailToken = process.env.LOGTAIL_SOURCE_TOKEN
const logtail = logtailToken ? new Logtail(logtailToken) : null

type LogContext = Record<string, unknown>

/**
 * Structured application logger that forwards logs to Logtail (Better Stack)
 * and errors to Sentry when configured, while always logging to stdout/stderr.
 */
export const logger = {
  info(message: string, context?: LogContext) {
    console.info(message, context ?? '')
    if (logtail) {
      logtail.info(message, context).catch(() => {})
    }
  },

  warn(message: string, context?: LogContext) {
    console.warn(message, context ?? '')
    if (logtail) {
      logtail.warn(message, context).catch(() => {})
    }
  },

  error(message: string, error?: unknown, context?: LogContext) {
    console.error(message, error ?? '', context ?? '')
    if (error) {
      Sentry.captureException(error, { extra: { message, ...context } })
    } else {
      Sentry.captureMessage(message, { level: 'error', extra: context })
    }
    if (logtail) {
      const errMessage = error instanceof Error ? error.message : String(error ?? '')
      logtail.error(message, { ...context, error: errMessage }).catch(() => {})
    }
  },
}
