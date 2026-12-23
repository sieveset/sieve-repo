import {
  LOG_SEVERITY,
  type LogContext,
  type Logger,
  type LogSeverity,
} from '../shared/infra/logger';

export interface LogEntry {
  readonly severity: LogSeverity;
  readonly message: string;
  /** Bound and per-call context, merged. */
  readonly context: LogContext;
}

/** Records every line, including those written through child loggers, in `entries`. */
export class FakeLogger implements Logger {
  constructor(
    readonly entries: LogEntry[] = [],
    private readonly bound: LogContext = {},
  ) {}

  info(message: string, context: LogContext = {}): void {
    this.record(LOG_SEVERITY.info, message, context);
  }

  warn(message: string, context: LogContext = {}): void {
    this.record(LOG_SEVERITY.warn, message, context);
  }

  error(message: string, context: LogContext = {}): void {
    this.record(LOG_SEVERITY.error, message, context);
  }

  child(context: LogContext): FakeLogger {
    return new FakeLogger(this.entries, { ...this.bound, ...context });
  }

  private record(severity: LogSeverity, message: string, context: LogContext): void {
    this.entries.push({ severity, message, context: { ...this.bound, ...context } });
  }
}
