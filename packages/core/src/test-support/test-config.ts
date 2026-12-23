import type { Config, SieveEnv } from '../shared/infra/config';

/** A valid Config for a project, without Stripe, that only logs Notifications. */
export function testConfig({
  projectId,
  sieveEnv = 'dev',
}: {
  readonly projectId: string;
  readonly sieveEnv?: SieveEnv;
}): Config {
  return {
    sieveEnv,
    firebase: { projectId },
    stripe: {},
    notifier: { kind: 'log', appUrl: 'http://localhost:9002' },
  };
}
