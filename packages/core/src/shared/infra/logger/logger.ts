import { SystemClock, type Clock } from '../clock';

/** Each Logger method's Cloud Logging severity, so its log viewer filters our lines by level. */
export const LOG_SEVERITY = { info: 'INFO', warn: 'WARNING', error: 'ERROR' } as const;
export type LogSeverity = (typeof LOG_SEVERITY)[keyof typeof LOG_SEVERITY];

/**
 * Fields added to log lines. The usual ones are `requestId` (one server request) and `uowId`
 * (one unit of work: a single `UnitOfWork.run` call, which ties together the lines of all its
 * attempts and its afterCommit callbacks). A thrown value goes under `error`.
 */
export type LogContext = Readonly<Record<string, unknown>>;

/**
 * Structured JSON logging: one line per call on stdout, for the host's log collector. Field names
 * follow Cloud Logging (`severity`, `message`, `time`).
 */
export interface Logger {
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  /** A logger that adds `context` to every line it writes. */
  child(context: LogContext): Logger;
}

export interface JsonLoggerOptions {
  readonly clock: Clock;
  readonly write: (line: string) => void;
  /** Added to every line. */
  readonly context?: LogContext;
}

export function createJsonLogger({ clock, write, context: bound = {} }: JsonLoggerOptions): Logger {
  const log = (severity: LogSeverity, message: string, context: LogContext = {}): void => {
    const fields: Record<string, unknown> = { ...bound, ...context };
    if ('error' in fields) fields['error'] = serialiseError(fields['error']);
    const time = new Date(clock.now()).toISOString();
    write(JSON.stringify({ ...fields, severity, message, time }));
  };
  return {
    info: (message, context) => {
      log(LOG_SEVERITY.info, message, context);
    },
    warn: (message, context) => {
      log(LOG_SEVERITY.warn, message, context);
    },
    error: (message, context) => {
      log(LOG_SEVERITY.error, message, context);
    },
    child: (context) => createJsonLogger({ clock, write, context: { ...bound, ...context } }),
  };
}

/** The process logger: one JSON line per call on stdout. */
export function createStdoutLogger(clock: Clock = new SystemClock()): Logger {
  return createJsonLogger({
    clock,
    write: (line) => {
      process.stdout.write(`${line}\n`);
    },
  });
}

/** JSON.stringify drops an Error's own fields, so copy out what a reader needs. */
function serialiseError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { message: String(error) };
  const code = (error as { code?: unknown }).code;
  return {
    name: error.name,
    message: error.message,
    ...(code !== undefined && { code }),
    stack: error.stack,
  };
}
