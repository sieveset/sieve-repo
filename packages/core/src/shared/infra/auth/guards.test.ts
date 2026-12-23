import { describe, expect, it } from 'vitest';
import { asUserId } from '../../domain';
import { requireAdmin, requireRole, requireUser } from './guards';
import type { Principal } from './principal';

const ADA = asUserId('ada');

function principal(overrides: Partial<Principal> = {}): Principal {
  return { uid: ADA, roles: [], isAdmin: false, emailVerified: true, ...overrides };
}

describe('requireUser', () => {
  it('returns the Principal, even with no Roles and an unverified email', () => {
    const newcomer = principal({ emailVerified: false });

    expect(requireUser(newcomer)).toBe(newcomer);
  });

  it('refuses an anonymous visitor as unauthenticated', () => {
    expect(() => requireUser(null)).toThrow(
      expect.objectContaining({ name: 'UnauthenticatedError', code: 'unauthenticated' }),
    );
  });
});

describe('requireRole', () => {
  it.each(['client', 'professional', 'reviewer'] as const)(
    'returns an Actor in the %s capacity',
    (role) => {
      const everyRole = principal({ roles: ['client', 'professional', 'reviewer'] });

      expect(requireRole(everyRole, role)).toEqual({ kind: role, userId: ADA });
    },
  );

  it('refuses a User without the Role as forbidden', () => {
    expect(() => requireRole(principal({ roles: ['professional'] }), 'client')).toThrow(
      expect.objectContaining({ name: 'ForbiddenError', code: 'forbidden' }),
    );
  });

  it('does not let an admin act in a Role they do not hold', () => {
    expect(() => requireRole(principal({ isAdmin: true }), 'client')).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
  });

  it('refuses an unverified email, even with the Role', () => {
    const unverified = principal({ roles: ['client'], emailVerified: false });

    expect(() => requireRole(unverified, 'client')).toThrow(
      expect.objectContaining({ name: 'ForbiddenError', code: 'email-unverified' }),
    );
  });

  it('reports a missing Role before an unverified email: verifying would not help', () => {
    expect(() => requireRole(principal({ emailVerified: false }), 'client')).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
  });

  it('refuses an anonymous visitor as unauthenticated', () => {
    expect(() => requireRole(null, 'client')).toThrow(
      expect.objectContaining({ code: 'unauthenticated' }),
    );
  });
});

describe('requireAdmin', () => {
  it('returns the admin Actor for a User holding the admin claim', () => {
    expect(requireAdmin(principal({ isAdmin: true }))).toEqual({ kind: 'admin', userId: ADA });
  });

  it('refuses a User without the claim, whatever their Roles', () => {
    const everyRole = principal({ roles: ['client', 'professional', 'reviewer'] });

    expect(() => requireAdmin(everyRole)).toThrow(expect.objectContaining({ code: 'forbidden' }));
  });

  it('refuses an admin whose email is unverified', () => {
    expect(() => requireAdmin(principal({ isAdmin: true, emailVerified: false }))).toThrow(
      expect.objectContaining({ code: 'email-unverified' }),
    );
  });

  it('reports a missing claim before an unverified email', () => {
    expect(() => requireAdmin(principal({ emailVerified: false }))).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
  });

  it('refuses an anonymous visitor as unauthenticated', () => {
    expect(() => requireAdmin(null)).toThrow(expect.objectContaining({ code: 'unauthenticated' }));
  });
});
