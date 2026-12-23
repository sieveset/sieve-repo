/**
 * The capacities a User holds, recorded on the User. Admin is a Role in the language but is held
 * only through the `admin` custom claim, so it is never one of these.
 */
export const ROLES = ['client', 'professional', 'reviewer'] as const;
export type Role = (typeof ROLES)[number];
