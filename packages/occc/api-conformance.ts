// Compile-time proof that the implementation (index.ts) and the declared API (public-api.d.ts)
// agree in both directions. This file has no runtime effect.
import * as impl from './index.js';
import type * as api from './public-api.js';

type Api = typeof api;
type Impl = typeof impl;
export const implMatchesApi: Api = impl;
export type ApiMatchesImpl = Impl extends Api ? (Api extends Impl ? true : never) : never;
export const bothDirections: ApiMatchesImpl = true;
