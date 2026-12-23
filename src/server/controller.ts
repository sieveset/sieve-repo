import 'server-only';
import type { z } from 'zod';
import {
  runAction,
  runQuery,
  type ActionResult,
  type ControllerDeps,
  type Endpoint,
} from '@sieve/core/infra/controller';
import { getPrincipal } from './auth';
import { ids, logger } from './deps';

const deps: ControllerDeps = { logger, ids, getPrincipal };

type EndpointFor<Schema extends z.ZodTypeAny, Auth, Data> = Omit<
  Endpoint<z.output<Schema>, Auth, Data>,
  'input'
> & { readonly input: Schema };

/**
 * A server action, for commands. Export it from a 'use server' file. It returns an ActionResult and
 * never throws, so a handler can't call `redirect()` or `notFound()`: the page acts on the result.
 */
export function action<Schema extends z.ZodTypeAny, Auth, Data>(
  endpoint: EndpointFor<Schema, Auth, Data>,
): (input: z.input<Schema>) => Promise<ActionResult<Data>> {
  return async (input) => runAction(deps, endpoint, input);
}

interface RouteContext {
  readonly params: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}

/**
 * A GET route handler, for reads: `export const GET = query({ ... })`. Its input is the search
 * parameters (the last one wins when repeated) and the route parameters, which take precedence.
 */
export function query<Schema extends z.ZodTypeAny, Auth, Data>(
  endpoint: EndpointFor<Schema, Auth, Data>,
): (request: Request, context: RouteContext) => Promise<Response> {
  return async (request, { params }) => {
    const input = {
      ...Object.fromEntries(new URL(request.url).searchParams),
      ...(await params),
    };
    const { status, body } = await runQuery(deps, endpoint, input);
    // The answer depends on who asks, so no shared cache may keep it.
    return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
  };
}
