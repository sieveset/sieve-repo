import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { FakeIdGenerator } from '../../../test-support/fake-id-generator';
import { FakeLogger } from '../../../test-support/fake-logger';
import {
  ActorNotAllowedError,
  asUserId,
  GuardViolationError,
  IllegalTransitionError,
  InvariantViolationError,
  ValidationError,
} from '../../domain';
import { ForbiddenError, requireRole, UnauthenticatedError, type Principal } from '../auth';
import { CorruptDocumentError } from '../persistence';
import { runAction, runQuery, type ControllerDeps } from './controller';

const ADA: Principal = {
  uid: asUserId('ada'),
  roles: ['client'],
  isAdmin: false,
  emailVerified: true,
};

function setup(principal: Principal | null = ADA): {
  deps: ControllerDeps;
  logger: FakeLogger;
} {
  const logger = new FakeLogger();
  return {
    logger,
    deps: {
      logger,
      ids: new FakeIdGenerator('ref'),
      getPrincipal: () => Promise.resolve(principal),
    },
  };
}

const titleInput = z.object({ title: z.string().min(3) });
const asClient = (principal: Principal | null) => requireRole(principal, 'client');

describe('runAction', () => {
  it("returns the handler's data, given the parsed input and the guard's Actor", async () => {
    const { deps } = setup();

    const result = await runAction(
      deps,
      {
        input: titleInput,
        auth: asClient,
        handler: ({ input, auth }) =>
          Promise.resolve(`${auth.kind} ${String(auth.userId)}: ${input.title}`),
      },
      { title: 'Data analyst' },
    );

    expect(result).toEqual({ ok: true, data: 'client ada: Data analyst' });
  });

  it.each([
    { who: 'an anonymous visitor', principal: null, code: 'unauthenticated' },
    { who: 'a User without the Role', principal: { ...ADA, roles: [] }, code: 'forbidden' },
    {
      who: 'an unverified User',
      principal: { ...ADA, emailVerified: false },
      code: 'email-unverified',
    },
  ])('refuses $who as $code, without looking at the input', async ({ principal, code }) => {
    const { deps, logger } = setup(principal);

    const result = await runAction(
      deps,
      { input: titleInput, auth: asClient, handler: () => Promise.resolve('ran') },
      { title: 42 },
    );

    expect(result).toEqual({ ok: false, error: { code } });
    expect(logger.entries).toEqual([]);
  });

  it('reports input that does not parse, field by field', async () => {
    const { deps, logger } = setup();

    const result = await runAction(
      deps,
      {
        input: z.object({ job: titleInput, openings: z.number() }),
        auth: asClient,
        handler: () => Promise.resolve('ran'),
      },
      { job: { title: 'x' }, openings: 'two' },
    );

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'invalid-input',
        issues: [
          { path: 'job.title', code: 'too_small' },
          { path: 'openings', code: 'invalid_type' },
        ],
      },
    });
    expect(logger.entries).toEqual([]);
  });

  it.each([
    {
      error: new ValidationError([{ path: 'budget', code: 'out-of-range' }]),
      expected: { code: 'validation-failed', issues: [{ path: 'budget', code: 'out-of-range' }] },
    },
    {
      error: new GuardViolationError(['intake-closed', 'no-free-seat']),
      expected: {
        code: 'guard-violation',
        issues: [
          { path: '', code: 'intake-closed' },
          { path: '', code: 'no-free-seat' },
        ],
      },
    },
    {
      error: new IllegalTransitionError('job', 'draft', 'deliver'),
      expected: { code: 'illegal-transition' },
    },
    {
      error: new ActorNotAllowedError('job', 'cancel', 'client', 'not-owner'),
      expected: { code: 'actor-not-allowed' },
    },
  ])('passes on the domain refusal $expected.code', async ({ error, expected }) => {
    const { deps, logger } = setup();

    const result = await runAction(
      deps,
      { input: titleInput, auth: asClient, handler: () => Promise.reject(error) },
      { title: 'Data analyst' },
    );

    expect(result).toEqual({ ok: false, error: expected });
    expect(logger.entries).toEqual([]);
  });

  it.each([
    new InvariantViolationError('ledger-unbalanced'),
    new CorruptDocumentError('users', 'ada', []),
    new Error('secret-host refused the connection'),
  ])('hides %s behind a ref that matches the one log line', async (error) => {
    const { deps, logger } = setup();

    const result = await runAction(
      deps,
      {
        input: titleInput,
        auth: asClient,
        handler: () => Promise.reject(error),
      },
      { title: 'Data analyst' },
    );

    expect(result).toEqual({ ok: false, error: { code: 'internal', ref: 'ref-1' } });
    expect(logger.entries).toEqual([
      expect.objectContaining({ severity: 'ERROR', context: { requestId: 'ref-1', error } }),
    ]);
  });

  it('hides a failure to resolve the Principal in the same way', async () => {
    const { deps } = setup();

    const result = await runAction(
      { ...deps, getPrincipal: () => Promise.reject(new Error('Firebase is down')) },
      { input: titleInput, auth: asClient, handler: () => Promise.resolve('ran') },
      { title: 'Data analyst' },
    );

    expect(result).toEqual({ ok: false, error: { code: 'internal', ref: 'ref-1' } });
  });

  it('runs a public endpoint for anyone, without resolving the Principal', async () => {
    const { deps } = setup();

    const result = await runAction(
      { ...deps, getPrincipal: () => Promise.reject(new Error('Firebase is down')) },
      {
        input: titleInput,
        auth: 'public',
        handler: ({ input }) => Promise.resolve(input.title),
      },
      { title: 'Data analyst' },
    );

    expect(result).toEqual({ ok: true, data: 'Data analyst' });
  });
});

describe('runQuery', () => {
  it('returns the same result as an action, with status 200', async () => {
    const { deps } = setup();

    const response = await runQuery(
      deps,
      { input: titleInput, auth: asClient, handler: ({ input }) => Promise.resolve(input) },
      { title: 'Data analyst' },
    );

    expect(response).toEqual({ status: 200, body: { ok: true, data: { title: 'Data analyst' } } });
  });

  it('reports input that does not parse as 400', async () => {
    const { deps } = setup();

    const response = await runQuery(
      deps,
      { input: titleInput, auth: asClient, handler: () => Promise.resolve('ran') },
      {},
    );

    expect(response).toMatchObject({ status: 400, body: { error: { code: 'invalid-input' } } });
  });

  it.each([
    { error: new UnauthenticatedError(), code: 'unauthenticated', status: 401 },
    { error: new ForbiddenError('forbidden'), code: 'forbidden', status: 403 },
    { error: new ForbiddenError('email-unverified'), code: 'email-unverified', status: 403 },
    {
      error: new ActorNotAllowedError('job', 'cancel', 'client', 'not-owner'),
      code: 'actor-not-allowed',
      status: 403,
    },
    { error: new ValidationError([]), code: 'validation-failed', status: 400 },
    { error: new GuardViolationError([]), code: 'guard-violation', status: 409 },
    {
      error: new IllegalTransitionError('job', 'draft', 'deliver'),
      code: 'illegal-transition',
      status: 409,
    },
    { error: new InvariantViolationError('ledger-unbalanced'), code: 'internal', status: 500 },
  ])('reports $code as $status', async ({ error, code, status }) => {
    const { deps } = setup();

    const response = await runQuery(
      deps,
      { input: titleInput, auth: asClient, handler: () => Promise.reject(error) },
      { title: 'Data analyst' },
    );

    expect(response).toMatchObject({ status, body: { ok: false, error: { code } } });
  });
});
