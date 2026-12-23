// One behavioural suite for every UnitOfWork: the in-memory fake (project core) and Firestore
// (project core-firestore) must pass the same tests, so service tests can trust the fake.
import { Timestamp } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';
import { GrpcStatus } from '../shared/infra/uow/grpc-status';
import {
  docRef,
  DocumentAlreadyExistsError,
  DocumentNotFoundError,
  DuplicateStagedWriteError,
  ReadAfterStagedWriteError,
  TxClosedError,
  type DocumentReader,
  type Tx,
  type UnitOfWork,
  type UnitOfWorkDeps,
} from '../shared/infra/uow';
import { FakeIdGenerator } from './fake-id-generator';
import { FakeLogger } from './fake-logger';

/**
 * A failed attempt as Firestore's SDK sees contention: any thrown value whose `code` is ABORTED
 * (not necessarily an Error), which it retries.
 */
const ABORTED = { code: GrpcStatus.ABORTED };

/** The SDK backs off between attempts (about 5 s over five), so give the give-up test room. */
const ALL_ATTEMPTS_TIMEOUT_MS = 30_000;

/** One storage backend: its unit of work and its reader outside any unit of work, over the same data. */
export interface Backend {
  readonly uow: UnitOfWork;
  readonly reader: DocumentReader;
}

export function describeUnitOfWorkContract(
  backend: string,
  makeBackend: (deps: UnitOfWorkDeps) => Backend,
): void {
  function setup() {
    const logger = new FakeLogger();
    const { uow, reader } = makeBackend({ ids: new FakeIdGenerator('uow'), logger });
    return { uow, reader, logger };
  }

  /** A unit of work that only stages writes. */
  function commit(uow: UnitOfWork, stage: (tx: Tx) => void): Promise<void> {
    return uow.run((tx) => {
      stage(tx);
      return Promise.resolve();
    });
  }

  /** What a Tx method throws when called, captured inside a unit of work. */
  function stagingError(uow: UnitOfWork, stage: (tx: Tx) => void): Promise<unknown> {
    return uow.run((tx) => {
      try {
        stage(tx);
      } catch (error) {
        return Promise.resolve(error);
      }
      return Promise.resolve(undefined);
    });
  }

  const JOB = docRef('jobs', 'job-1');
  const OTHER_JOB = docRef('jobs', 'job-2');

  describe(`UnitOfWork contract (${backend})`, () => {
    it('commits a staged write, readable by the next run', async () => {
      const { uow } = setup();

      await commit(uow, (tx) => {
        tx.set(JOB, { title: 'Data Analyst', seats: 3 });
      });

      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({
        title: 'Data Analyst',
        seats: 3,
      });
    });

    it('reads committed data outside any unit of work, and undefined for a missing document', async () => {
      const { uow, reader } = setup();

      await commit(uow, (tx) => {
        tx.set(JOB, { title: 'Data Analyst', seats: 3 });
      });

      await expect(reader.get(JOB)).resolves.toEqual({ title: 'Data Analyst', seats: 3 });
      await expect(reader.get(OTHER_JOB)).resolves.toBeUndefined();
    });

    it('refuses to read a document already staged in the same Tx', async () => {
      const { uow } = setup();

      const reread = uow.run((tx) => {
        tx.set(JOB, { title: 'Data Analyst' });
        return tx.get(JOB);
      });

      await expect(reread).rejects.toThrow(ReadAfterStagedWriteError);
      await expect(uow.run((tx) => tx.get(JOB))).resolves.toBeUndefined();
    });

    it('refuses a second staged write to the same document, and commits nothing', async () => {
      const { uow } = setup();

      const twice = commit(uow, (tx) => {
        tx.set(OTHER_JOB, { title: 'Analyst' });
        tx.set(JOB, { title: 'Data Analyst' });
        tx.set(JOB, { title: 'Senior Data Analyst' });
      });

      await expect(twice).rejects.toThrow(DuplicateStagedWriteError);
      await expect(uow.run((tx) => tx.get(OTHER_JOB))).resolves.toBeUndefined();
    });

    it('creates a document that does not exist yet', async () => {
      const { uow } = setup();

      await commit(uow, (tx) => {
        tx.create(JOB, { title: 'Data Analyst' });
      });

      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({ title: 'Data Analyst' });
    });

    it('fails to create a document that exists, and commits nothing', async () => {
      const { uow } = setup();
      await commit(uow, (tx) => {
        tx.set(JOB, { title: 'Data Analyst' });
      });

      const duplicate = commit(uow, (tx) => {
        tx.set(OTHER_JOB, { title: 'Analyst' });
        tx.create(JOB, { title: 'Senior Data Analyst' });
      });

      await expect(duplicate).rejects.toThrow(DocumentAlreadyExistsError);
      await expect(uow.run((tx) => tx.get(OTHER_JOB))).resolves.toBeUndefined();
      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({ title: 'Data Analyst' });
    });

    it('updates top-level fields, replacing a nested map whole and keeping the rest', async () => {
      const { uow } = setup();
      await commit(uow, (tx) => {
        tx.set(JOB, {
          title: 'Data Analyst',
          seats: 3,
          fee: { amountMinor: 5000, currency: 'USD' },
        });
      });

      await commit(uow, (tx) => {
        tx.update(JOB, { seats: 4, fee: { amountMinor: 0 } });
      });

      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({
        title: 'Data Analyst',
        seats: 4,
        fee: { amountMinor: 0 },
      });
    });

    it('refuses a dotted field path in an update', async () => {
      const { uow } = setup();

      const error = await stagingError(uow, (tx) => {
        tx.update(JOB, { 'fee.amountMinor': 0 });
      });

      expect(error).toBeInstanceOf(TypeError);
      expect((error as Error).message).toMatch(/"fee\.amountMinor"/);
    });

    it('refuses an update with no fields', async () => {
      const { uow } = setup();

      const error = await stagingError(uow, (tx) => {
        tx.update(JOB, {});
      });

      expect(error).toBeInstanceOf(TypeError);
    });

    it('fails to update a document that does not exist, and commits nothing', async () => {
      const { uow } = setup();

      const missing = commit(uow, (tx) => {
        tx.set(OTHER_JOB, { title: 'Analyst' });
        tx.update(JOB, { seats: 4 });
      });

      await expect(missing).rejects.toThrow(DocumentNotFoundError);
      await expect(uow.run((tx) => tx.get(OTHER_JOB))).resolves.toBeUndefined();
      await expect(uow.run((tx) => tx.get(JOB))).resolves.toBeUndefined();
    });

    it('deletes a document, and deleting a missing one is a no-op', async () => {
      const { uow } = setup();
      await commit(uow, (tx) => {
        tx.set(JOB, { title: 'Data Analyst' });
      });

      await commit(uow, (tx) => {
        tx.delete(JOB);
        tx.delete(OTHER_JOB);
      });

      await expect(uow.run((tx) => tx.get(JOB))).resolves.toBeUndefined();
    });

    it('runs afterCommit callbacks after the commit, in order, before run resolves', async () => {
      const { uow } = setup();
      const calls: string[] = [];

      const result = await uow.run((tx) => {
        tx.set(JOB, { title: 'Data Analyst' });
        tx.afterCommit(async () => {
          const committed = await uow.run((next) => next.get(JOB));
          calls.push(`first saw ${String(committed?.['title'])}`);
        });
        tx.afterCommit(() => {
          calls.push('second');
        });
        return Promise.resolve('published');
      });

      expect(result).toBe('published');
      expect(calls).toEqual(['first saw Data Analyst', 'second']);
    });

    it('logs a failing afterCommit callback with the uowId, then runs the rest', async () => {
      const { uow, logger } = setup();
      const failure = new Error('push provider down');
      const calls: string[] = [];

      const result = await uow.run((tx) => {
        tx.set(JOB, { title: 'Data Analyst' });
        tx.afterCommit(() => Promise.reject(failure));
        tx.afterCommit(() => {
          calls.push('second');
        });
        return Promise.resolve('published');
      });

      expect(result).toBe('published');
      expect(calls).toEqual(['second']);
      expect(logger.entries).toEqual([
        {
          severity: 'ERROR',
          message: 'afterCommit callback failed',
          context: { uowId: 'uow-1', error: failure },
        },
      ]);
    });

    it('retries an aborted attempt, discarding its writes and callbacks', async () => {
      const { uow } = setup();
      const calls: string[] = [];
      let attempts = 0;

      const result = await uow.run((tx) => {
        attempts += 1;
        const attempt = attempts;
        tx.set(attempt === 1 ? OTHER_JOB : JOB, { attempt });
        tx.afterCommit(() => {
          calls.push(`attempt ${String(attempt)}`);
        });
        if (attempt === 1) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the SDK retries on `code` alone
          return Promise.reject(ABORTED);
        }
        return Promise.resolve(attempt);
      });

      expect(result).toBe(2);
      expect(calls).toEqual(['attempt 2']);
      await expect(uow.run((tx) => tx.get(OTHER_JOB))).resolves.toBeUndefined();
      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({ attempt: 2 });
    });

    it(
      'gives up after 5 aborted attempts, rethrowing the last error and committing nothing',
      async () => {
        const { uow } = setup();
        const calls: string[] = [];
        let attempts = 0;

        const exhausted = uow.run((tx) => {
          attempts += 1;
          tx.set(JOB, { attempt: attempts });
          tx.afterCommit(() => {
            calls.push('ran');
          });
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the SDK retries on `code` alone
          return Promise.reject(ABORTED);
        });

        await expect(exhausted).rejects.toBe(ABORTED);
        expect(attempts).toBe(5);
        expect(calls).toEqual([]);
        await expect(uow.run((tx) => tx.get(JOB))).resolves.toBeUndefined();
      },
      ALL_ATTEMPTS_TIMEOUT_MS,
    );

    it('keeps one uowId across the retries of a run', async () => {
      const { uow, logger } = setup();
      let attempts = 0;

      await uow.run((tx) => {
        attempts += 1;
        tx.set(JOB, { attempt: attempts });
        tx.afterCommit(() => Promise.reject(new Error('first run')));
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the SDK retries on `code` alone
        return attempts === 1 ? Promise.reject(ABORTED) : Promise.resolve();
      });
      await uow.run((tx) => {
        tx.afterCommit(() => Promise.reject(new Error('second run')));
        return Promise.resolve();
      });

      expect(attempts).toBe(2);
      expect(logger.entries.map((entry) => entry.context['uowId'])).toEqual(['uow-1', 'uow-2']);
    });

    it('rethrows any other error from work, committing nothing and running no callback', async () => {
      const { uow } = setup();
      const failure = new Error('guard violated');
      const calls: string[] = [];

      const failed = uow.run((tx) => {
        tx.set(JOB, { title: 'Data Analyst' });
        tx.afterCommit(() => {
          calls.push('ran');
        });
        return Promise.reject(failure);
      });

      await expect(failed).rejects.toBe(failure);
      expect(calls).toEqual([]);
      await expect(uow.run((tx) => tx.get(JOB))).resolves.toBeUndefined();
    });

    it('refuses any use of a Tx after its run has ended', async () => {
      const { uow } = setup();
      const leaked = await uow.run((tx) => Promise.resolve(tx));

      expect(() => {
        leaked.set(JOB, { title: 'Data Analyst' });
      }).toThrow(TxClosedError);
      expect(() => {
        leaked.afterCommit(() => undefined);
      }).toThrow(TxClosedError);
      await expect(leaked.get(JOB)).rejects.toThrow(TxClosedError);
    });

    it('refuses any use of a Tx after its attempt failed', async () => {
      const { uow } = setup();
      let leaked: Tx | undefined;

      await expect(
        uow.run((tx) => {
          leaked = tx;
          return Promise.reject(new Error('guard violated'));
        }),
      ).rejects.toThrow('guard violated');

      expect(() => {
        leaked?.delete(JOB);
      }).toThrow(TxClosedError);
    });

    it('commits the data as it was when the write was staged', async () => {
      const { uow } = setup();
      const data = { title: 'Data Analyst', tags: ['sql'] };

      await commit(uow, (tx) => {
        tx.set(JOB, data);
        data.title = 'changed';
        data.tags.push('changed');
      });

      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({
        title: 'Data Analyst',
        tags: ['sql'],
      });
    });

    it('hands each read its own copy of the data', async () => {
      const { uow } = setup();
      await commit(uow, (tx) => {
        tx.set(JOB, { tags: ['sql'] });
      });

      const read = await uow.run((tx) => tx.get(JOB));
      (read?.['tags'] as string[]).push('changed');

      await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({ tags: ['sql'] });
    });

    it('refuses an undefined field value when the write is staged, naming the field', async () => {
      const { uow } = setup();

      const error = await stagingError(uow, (tx) => {
        tx.set(JOB, { title: 'Data Analyst', fee: { amountMinor: undefined } });
      });

      expect(error).toBeInstanceOf(TypeError);
      expect((error as Error).message).toMatch(/"fee\.amountMinor"/);
    });

    it('stores a Timestamp and reads it back as a Timestamp', async () => {
      const { uow } = setup();
      const publishedAt = Timestamp.fromMillis(Date.UTC(2027, 0, 1));

      await commit(uow, (tx) => {
        tx.set(JOB, { publishedAt });
      });

      const read = await uow.run((tx) => tx.get(JOB));
      expect(read?.['publishedAt']).toBeInstanceOf(Timestamp);
      expect((read?.['publishedAt'] as Timestamp).isEqual(publishedAt)).toBe(true);
    });

    it('stores a Date and reads it back as a Timestamp', async () => {
      const { uow } = setup();
      const publishedAt = new Date(Date.UTC(2027, 0, 1));

      await commit(uow, (tx) => {
        tx.set(JOB, { publishedAt });
      });

      const read = await uow.run((tx) => tx.get(JOB));
      expect(read?.['publishedAt']).toBeInstanceOf(Timestamp);
      expect((read?.['publishedAt'] as Timestamp).toMillis()).toBe(publishedAt.getTime());
    });

    it('refuses a class instance a mapper forgot to convert, naming the field', async () => {
      const { uow } = setup();
      class Money {
        constructor(readonly amountMinor: number) {}
      }

      const error = await stagingError(uow, (tx) => {
        tx.set(JOB, { fee: { total: new Money(5000) } });
      });

      expect(error).toBeInstanceOf(TypeError);
      expect((error as Error).message).toMatch(/Money.*"fee\.total"/);
    });
  });
}
