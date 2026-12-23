import { describe, expect, it } from 'vitest';
import { invariantOf } from '../../test-support/assertions';
import {
  ACTOR_KINDS,
  SYSTEM_ACTOR,
  adminActor,
  asUserId,
  clientActor,
  professionalActor,
  requireUserId,
  reviewerActor,
} from './index';

describe('actor', () => {
  it('kinds', () => {
    expect(ACTOR_KINDS).toEqual(['client', 'professional', 'reviewer', 'admin', 'system']);
  });
  it('constructors', () => {
    const u = asUserId('u1');
    expect(clientActor(u)).toEqual({ kind: 'client', userId: u });
    expect(professionalActor(u)).toEqual({ kind: 'professional', userId: u });
    expect(reviewerActor(u)).toEqual({ kind: 'reviewer', userId: u });
    expect(adminActor(u)).toEqual({ kind: 'admin', userId: u });
    expect(SYSTEM_ACTOR).toEqual({ kind: 'system', userId: null });
  });
  it('requireUserId', () => {
    const u = asUserId('u1');
    expect(requireUserId(clientActor(u))).toBe(u);
    expect(invariantOf(() => requireUserId(SYSTEM_ACTOR))).toBe('actor-without-user');
  });
});
