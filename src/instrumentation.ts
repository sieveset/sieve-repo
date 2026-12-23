// Next calls register() once per server instance, before it serves a request (not during `next build`).
// A bad environment stops the server here, instead of failing the first request that needs the config.
// Node runtime only: the config and Admin SDK never run on the edge (ADR-0008).
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getConfig } = await import('@sieve/core/infra/config');
    getConfig();
  }
}
