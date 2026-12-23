import { describe, expect, it } from 'vitest';
import { FakeIdGenerator } from '../../../test-support/fake-id-generator';
import { FakeLogger } from '../../../test-support/fake-logger';
import { fakeBackend, FakeUnitOfWork } from '../../../test-support/fake-unit-of-work';
import { describeUnitOfWorkContract } from '../../../test-support/unit-of-work.contract';
import { docRef } from './unit-of-work';

describeUnitOfWorkContract('in-memory fake', fakeBackend);

describe('FakeUnitOfWork seed and peek', () => {
  const JOB = docRef('jobs', 'job-1');
  const fake = () =>
    new FakeUnitOfWork({ ids: new FakeIdGenerator('uow'), logger: new FakeLogger() });

  it('serves a seeded document to the next run', async () => {
    const uow = fake();
    uow.seed(JOB, { title: 'Data Analyst' });

    await expect(uow.run((tx) => tx.get(JOB))).resolves.toEqual({ title: 'Data Analyst' });
  });

  it('shows what a run committed, and undefined for a missing document', async () => {
    const uow = fake();

    await uow.run((tx) => {
      tx.set(JOB, { title: 'Data Analyst' });
      return Promise.resolve();
    });

    expect(uow.peek(JOB)).toEqual({ title: 'Data Analyst' });
    expect(uow.peek(docRef('jobs', 'job-2'))).toBeUndefined();
  });

  it('copies on seed and on peek, so the test cannot change the stored document', () => {
    const uow = fake();
    const data = { tags: ['sql'] };

    uow.seed(JOB, data);
    data.tags.push('after seed');
    (uow.peek(JOB)?.['tags'] as string[]).push('after peek');

    expect(uow.peek(JOB)).toEqual({ tags: ['sql'] });
  });

  it('refuses to seed data Firestore could not store', () => {
    expect(() => {
      fake().seed(JOB, { title: undefined });
    }).toThrow(TypeError);
  });
});

describe('docRef', () => {
  it('joins a collection and an id into a document path', () => {
    expect(docRef('jobs', 'job-1')).toBe('jobs/job-1');
  });

  it('adds subcollection pairs', () => {
    expect(docRef('jobs', 'job-1', 'notes', 'note-1')).toBe('jobs/job-1/notes/note-1');
  });

  it('refuses a subcollection without an id', () => {
    expect(() => docRef('jobs', 'job-1', 'notes')).toThrow(TypeError);
  });

  it.each(['', 'a/b'])('refuses the segment %j', (segment) => {
    expect(() => docRef('jobs', segment)).toThrow(TypeError);
  });
});
