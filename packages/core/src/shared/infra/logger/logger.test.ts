import { describe, expect, it } from 'vitest';
import { FakeClock } from '../../../test-support/fake-clock';
import { T0 } from '../../../test-support/fixtures';
import { createJsonLogger } from './logger';

function capture() {
  const lines: string[] = [];
  const logger = createJsonLogger({ clock: new FakeClock(T0), write: (line) => lines.push(line) });
  const parsed = (): unknown[] => lines.map((line) => JSON.parse(line) as unknown);
  return { logger, lines, parsed };
}

describe('JSON logger', () => {
  it('writes one JSON line per call with severity, message, time and context', () => {
    const { logger, lines, parsed } = capture();

    logger.info('job published', { jobId: 'job-1' });

    expect(lines).toHaveLength(1);
    expect(parsed()).toEqual([
      {
        severity: 'INFO',
        message: 'job published',
        time: '2027-01-01T00:00:00.000Z',
        jobId: 'job-1',
      },
    ]);
  });

  it('binds request and unit-of-work context to every line of a child logger', () => {
    const { logger, parsed } = capture();

    const child = logger.child({ requestId: 'req-1' }).child({ uowId: 'uow-1' });
    child.info('committed', { jobId: 'job-1' });
    logger.info('unrelated');

    expect(parsed()).toEqual([
      expect.objectContaining({ requestId: 'req-1', uowId: 'uow-1', jobId: 'job-1' }),
      expect.not.objectContaining({ requestId: 'req-1' }),
    ]);
  });

  it('marks warnings and errors with Cloud Logging severities', () => {
    const { logger, parsed } = capture();

    logger.warn('slow commit');
    logger.error('commit failed');

    expect(parsed()).toEqual([
      expect.objectContaining({ severity: 'WARNING', message: 'slow commit' }),
      expect.objectContaining({ severity: 'ERROR', message: 'commit failed' }),
    ]);
  });

  it('serialises a thrown Error with its name, message, stack and code', () => {
    const { logger, parsed } = capture();
    const failure = Object.assign(new TypeError('boom'), { code: 'aborted' });

    logger.error('afterCommit callback failed', { uowId: 'uow-1', error: failure });

    expect(parsed()).toEqual([
      expect.objectContaining({
        uowId: 'uow-1',
        error: {
          name: 'TypeError',
          message: 'boom',
          code: 'aborted',
          stack: expect.stringContaining('TypeError: boom') as unknown,
        },
      }),
    ]);
  });

  it('records a thrown non-Error value as text', () => {
    const { logger, parsed } = capture();

    logger.error('rejected', { error: 'plain string' });

    expect(parsed()).toEqual([expect.objectContaining({ error: { message: 'plain string' } })]);
  });

  it('never lets context overwrite severity, message or time', () => {
    const { logger, parsed } = capture();

    logger.info('real message', { severity: 'DEBUG', message: 'spoofed', time: 'never' });

    expect(parsed()).toEqual([
      { severity: 'INFO', message: 'real message', time: '2027-01-01T00:00:00.000Z' },
    ]);
  });
});
