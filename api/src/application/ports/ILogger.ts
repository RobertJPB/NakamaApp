export type LogContext = Record<string, unknown>

export interface ILogger {
  info(arg1: unknown, arg2?: string | LogContext): void
  warn(arg1: unknown, arg2?: string | LogContext): void
  error(arg1: unknown, arg2?: string | LogContext): void
  debug(arg1: unknown, arg2?: string | LogContext): void
}

export class NoopLogger implements ILogger {
  info(): void {}
  warn(): void {}
  error(): void {}
  debug(): void {}
}
