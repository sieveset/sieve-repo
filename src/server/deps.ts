import 'server-only';
import { FirestoreAutoIdGenerator } from '@sieve/core/infra/ids';
import { createStdoutLogger } from '@sieve/core/infra/logger';

/** The app's one logger and id generator, shared by the controllers, handlers and adapters. */
export const logger = createStdoutLogger();
export const ids = new FirestoreAutoIdGenerator();
