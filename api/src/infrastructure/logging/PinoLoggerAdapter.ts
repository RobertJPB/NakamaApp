import { ILogger, LogContext } from '../../application/ports/ILogger'
import { logger } from '../../config/logger'

export class PinoLoggerAdapter implements ILogger {
  info(arg1: unknown, arg2?: string | LogContext): void {
    if (typeof arg1 === 'string') {
      logger.info(arg2 ? (arg2 as object) : {}, arg1)
    } else {
      logger.info(arg1 as object, arg2 as string | undefined)
    }
  }

  warn(arg1: unknown, arg2?: string | LogContext): void {
    if (typeof arg1 === 'string') {
      logger.warn(arg2 ? (arg2 as object) : {}, arg1)
    } else {
      logger.warn(arg1 as object, arg2 as string | undefined)
    }
  }

  error(arg1: unknown, arg2?: string | LogContext): void {
    if (typeof arg1 === 'string') {
      logger.error(arg2 ? (arg2 as object) : {}, arg1)
    } else {
      logger.error(arg1 as object, arg2 as string | undefined)
    }
  }

  debug(arg1: unknown, arg2?: string | LogContext): void {
    if (typeof arg1 === 'string') {
      logger.debug(arg2 ? (arg2 as object) : {}, arg1)
    } else {
      logger.debug(arg1 as object, arg2 as string | undefined)
    }
  }
}

export const appLogger = new PinoLoggerAdapter()
