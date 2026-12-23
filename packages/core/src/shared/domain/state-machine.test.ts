import { describe, expect, it } from 'vitest';
import {
  ActorNotAllowedError,
  IllegalTransitionError,
  InvariantViolationError,
  SYSTEM_ACTOR,
  adminActor,
  asUserId,
  assertCommandActor,
  assertOwner,
  assertTransition,
  canTransition,
  clientActor,
  defineMachine,
  findTransition,
  isTerminal,
  type Actor,
  type ActorKind,
  type Machine,
  type UserId,
} from './index';

type S = 'a' | 'b' | 'c';
type E = 'go' | 'stop' | 'stay';

const DEF: Machine<S, E> = {
  name: 'Toy',
  states: ['a', 'b', 'c'],
  events: ['go', 'stop', 'stay'],
  terminal: ['c'],
  transitions: [
    { from: ['a'], event: 'go', to: 'b', actors: ['client'] },
    { from: ['a', 'b'], event: 'stop', to: 'c', actors: ['system', 'admin'] },
    { from: ['c'], event: 'stay', to: 'c', actors: ['system'] },
  ],
};

const client = clientActor(asUserId('u1'));

describe('state-machine kit', () => {
  it('defineMachine returns a valid definition unchanged', () => {
    expect(defineMachine(DEF)).toBe(DEF);
  });

  it('defineMachine rejects malformed definitions', () => {
    const bad = (patch: Partial<Machine<S, E>>, invariant: string) => {
      try {
        defineMachine({ ...DEF, ...patch });
        expect.unreachable();
      } catch (e) {
        expect(e).toBeInstanceOf(InvariantViolationError);
        expect((e as InvariantViolationError).invariant).toBe(invariant);
      }
    };
    bad({ states: ['a', 'a', 'b', 'c'] }, 'Toy:duplicate-state');
    bad({ events: ['go', 'go', 'stop', 'stay'] }, 'Toy:duplicate-event');
    bad({ terminal: ['x' as S] }, 'Toy:unknown-terminal-state:x');
    bad(
      { transitions: [{ from: ['a'], event: 'fly' as E, to: 'b', actors: ['client'] }] },
      'Toy:unknown-event:fly',
    );
    bad(
      { transitions: [{ from: ['a'], event: 'go', to: 'z' as S, actors: ['client'] }] },
      'Toy:unknown-state:z',
    );
    bad(
      { transitions: [{ from: ['z' as S], event: 'go', to: 'b', actors: ['client'] }] },
      'Toy:unknown-state:z',
    );
    bad(
      { transitions: [{ from: ['a'], event: 'go', to: 'b', actors: [] }] },
      'Toy:row-without-actors:go',
    );
    bad(
      { transitions: [{ from: [], event: 'go', to: 'b', actors: ['client'] }] },
      'Toy:row-without-from:go',
    );
    bad(
      {
        transitions: [
          { from: ['a'], event: 'go', to: 'b', actors: ['client'] },
          { from: ['a'], event: 'go', to: 'c', actors: ['client'] },
        ],
      },
      'Toy:duplicate-transition:a:go',
    );
    bad(
      { transitions: [{ from: ['c'], event: 'go', to: 'a', actors: ['client'] }] },
      'Toy:terminal-state-has-exit:c',
    );
  });

  it('findTransition finds the row or undefined', () => {
    const m = defineMachine(DEF);
    expect(findTransition(m, 'b', 'stop')?.to).toBe('c');
    expect(findTransition(m, 'b', 'go')).toBeUndefined();
  });

  it('assertTransition returns the target, or throws the right error', () => {
    const m = defineMachine(DEF);
    expect(assertTransition(m, 'a', 'go', client)).toBe('b');
    expect(assertTransition(m, 'c', 'stay', SYSTEM_ACTOR)).toBe('c');
    expect(() => assertTransition(m, 'b', 'go', client)).toThrow(IllegalTransitionError);
    try {
      assertTransition(m, 'a', 'go', SYSTEM_ACTOR);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ActorNotAllowedError);
      expect((e as ActorNotAllowedError).reason).toBe('actor-kind');
    }
  });

  it('canTransition mirrors assertTransition without throwing', () => {
    const m = defineMachine(DEF);
    expect(canTransition(m, 'a', 'go', client)).toBe(true);
    expect(canTransition(m, 'a', 'go', SYSTEM_ACTOR)).toBe(false);
    expect(canTransition(m, 'c', 'go', client)).toBe(false);
  });

  it('isTerminal', () => {
    const m = defineMachine(DEF);
    expect(isTerminal(m, 'c')).toBe(true);
    expect(isTerminal(m, 'a')).toBe(false);
  });

  it('assertOwner throws ActorNotAllowedError(not-owner) when not owner', () => {
    const m = defineMachine(DEF);
    expect(() => {
      assertOwner(true, m, 'go', client);
    }).not.toThrow();
    try {
      assertOwner(false, m, 'go', client);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ActorNotAllowedError);
      expect((e as ActorNotAllowedError).reason).toBe('not-owner');
    }
  });

  it('assertCommandActor checks the kind, then ownership when an owner is given', () => {
    const m = defineMachine(DEF);
    const owner = asUserId('u1');
    const reasonOf = (
      actor: Actor,
      allowed: readonly ActorKind[],
      ownerId: UserId | null = null,
    ): unknown => {
      try {
        assertCommandActor(m, 'edit', actor, allowed, ownerId);
        return null;
      } catch (e) {
        expect(e).toBeInstanceOf(ActorNotAllowedError);
        const err = e as ActorNotAllowedError;
        expect(err.machine).toBe('Toy');
        expect(err.event).toBe('edit');
        return err.reason;
      }
    };
    expect(reasonOf(client, ['client'])).toBeNull();
    expect(reasonOf(client, ['client'], owner)).toBeNull();
    expect(reasonOf(SYSTEM_ACTOR, ['admin', 'system'])).toBeNull();
    expect(reasonOf(adminActor(owner), ['client'], owner)).toBe('actor-kind');
    expect(reasonOf(clientActor(asUserId('u2')), ['client'], owner)).toBe('not-owner');
  });
});
