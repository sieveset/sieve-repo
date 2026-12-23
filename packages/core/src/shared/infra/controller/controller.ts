import type { z } from 'zod';
import {
  ActorNotAllowedError,
  GuardViolationError,
  IllegalTransitionError,
  ValidationError,
} from '../../domain';
import { ForbiddenError, UnauthenticatedError, type Principal } from '../auth';
import type { IdGenerator } from '../ids';
import type { Logger } from '../logger';
import type { ActionError, ActionErrorCode, ActionResult } from './action-result';

export interface ControllerDeps {
  readonly logger: Logger;
  readonly ids: IdGenerator;
  /** The Principal of the current request; null for an anonymous visitor. */
  readonly getPrincipal: () => Promise<Principal | null>;
}

export interface Endpoint<Input, Auth, Data> {
  readonly input: z.ZodType<Input, z.ZodTypeDef, unknown>;
  /**
   * A guard such as `requireAdmin`, or 'public' when anyone may call it, signed in or not. It is
   * required, so a guard is never left out by accident.
   */
  readonly auth: ((principal: Principal | null) => Auth) | 'public';
  /** Receives what the guard returned as `auth` (nothing, for a public endpoint). */
  readonly handler: (request: { readonly input: Input; readonly auth: Auth }) => Promise<Data>;
}

/**
 * Runs one request: the guard, then the input, then the handler. Never throws. A refusal is returned
 * by its code; anything unexpected is logged and returned as `internal`, with a `ref` and no message.
 */
export async function runAction<Input, Auth, Data>(
  { logger, ids, getPrincipal }: ControllerDeps,
  { input, auth, handler }: Endpoint<Input, Auth, Data>,
  rawInput: unknown,
): Promise<ActionResult<Data>> {
  try {
    // 'public' gives the compiler nothing to infer Auth from, so it is `unknown`, which undefined fits.
    const granted = auth === 'public' ? (undefined as Auth) : auth(await getPrincipal());
    const parsed = input.safeParse(rawInput);
    if (!parsed.success) return { ok: false, error: invalidInput(parsed.error) };
    return { ok: true, data: await handler({ input: parsed.data, auth: granted }) };
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal !== undefined) return { ok: false, error: refusal };
    const ref = ids.next();
    logger.error('Request failed', { requestId: ref, error });
    return { ok: false, error: { code: 'internal', ref } };
  }
}

export interface QueryResponse<Data> {
  readonly status: number;
  readonly body: ActionResult<Data>;
}

const ERROR_STATUS: Readonly<Record<ActionErrorCode, number>> = {
  'invalid-input': 400,
  'validation-failed': 400,
  unauthenticated: 401,
  forbidden: 403,
  'email-unverified': 403,
  'actor-not-allowed': 403,
  'illegal-transition': 409,
  'guard-violation': 409,
  internal: 500,
};

/** `runAction` for an HTTP endpoint: the same result, with the status that goes with it. */
export async function runQuery<Input, Auth, Data>(
  deps: ControllerDeps,
  endpoint: Endpoint<Input, Auth, Data>,
  rawInput: unknown,
): Promise<QueryResponse<Data>> {
  const body = await runAction(deps, endpoint, rawInput);
  return { status: body.ok ? 200 : ERROR_STATUS[body.error.code], body };
}

function invalidInput(error: z.ZodError): ActionError {
  return {
    code: 'invalid-input',
    issues: error.issues.map((issue) => ({ path: issue.path.join('.'), code: issue.code })),
  };
}

/** What to tell the caller about an expected refusal; undefined for everything else. */
function refusalOf(error: unknown): ActionError | undefined {
  if (error instanceof ValidationError) return { code: error.code, issues: error.issues };
  if (error instanceof GuardViolationError) {
    return { code: error.code, issues: error.violations.map((code) => ({ path: '', code })) };
  }
  if (
    error instanceof UnauthenticatedError ||
    error instanceof ForbiddenError ||
    error instanceof ActorNotAllowedError ||
    error instanceof IllegalTransitionError
  ) {
    return { code: error.code };
  }
  return undefined;
}
