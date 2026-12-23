/** Nominal typing helper: `Brand<string, 'JobId'>` is a string that cannot be mixed up with other ids. */
export type Brand<T, B extends string> = T & { readonly __brand: B };
