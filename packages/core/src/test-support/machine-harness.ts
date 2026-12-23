// Generic exhaustive tests for a state machine table.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ACTOR_KINDS,
  ActorNotAllowedError,
  DomainError,
  IllegalTransitionError,
  assertTransition,
  canTransition,
  isTerminal,
  type ActorKind,
  type Machine,
} from '../shared/domain';
import { asUserId } from '../shared/domain';

/** The expected table, written independently of the implementation (from domain-core-spec.md §7–§9). */
export interface ExpectedRow<S extends string, E extends string> {
  readonly from: S;
  readonly event: E;
  readonly to: S;
  readonly actors: readonly ActorKind[];
}

function actorOf(kind: ActorKind) {
  return { kind, userId: kind === 'system' ? null : asUserId(`${kind}-x`) };
}

/**
 * Registers tests proving that `machine`:
 *  - has exactly the expected states, events, terminal states and rows (no more, no less);
 *  - allows every expected (from, event) for every listed actor kind and returns `to`;
 *  - rejects every other actor kind with ActorNotAllowedError;
 *  - rejects every (state, event) pair NOT in the table with IllegalTransitionError;
 *  - (property) random event sequences from any state never leave the state set, and a terminal
 *    state is never left.
 */
export function describeMachineTable<S extends string, E extends string>(
  title: string,
  machine: Machine<S, E>,
  expected: {
    readonly states: readonly S[];
    readonly events: readonly E[];
    readonly terminal: readonly S[];
    readonly rows: readonly ExpectedRow<S, E>[];
  },
): void {
  describe(title, () => {
    it('has exactly the expected states, events and terminal states', () => {
      expect([...machine.states].sort()).toEqual([...expected.states].sort());
      expect([...machine.events].sort()).toEqual([...expected.events].sort());
      expect([...machine.terminal].sort()).toEqual([...expected.terminal].sort());
    });

    it('has exactly the expected (from, event) → to rows', () => {
      const actual = machine.transitions
        .flatMap((row) =>
          row.from.map(
            (from) => `${from} --${row.event}--> ${row.to} [${[...row.actors].sort().join(',')}]`,
          ),
        )
        .sort();
      const wanted = expected.rows
        .map(
          (row) => `${row.from} --${row.event}--> ${row.to} [${[...row.actors].sort().join(',')}]`,
        )
        .sort();
      expect(actual).toEqual(wanted);
    });

    for (const row of expected.rows) {
      for (const kind of ACTOR_KINDS) {
        const allowed = row.actors.includes(kind);
        it(`${row.from} --${row.event}--> ${allowed ? row.to : 'rejects'} for ${kind}`, () => {
          const actor = actorOf(kind);
          if (allowed) {
            expect(assertTransition(machine, row.from, row.event, actor)).toBe(row.to);
            expect(canTransition(machine, row.from, row.event, actor)).toBe(true);
          } else {
            expect(() => assertTransition(machine, row.from, row.event, actor)).toThrow(
              ActorNotAllowedError,
            );
            expect(canTransition(machine, row.from, row.event, actor)).toBe(false);
          }
        });
      }
    }

    it('rejects every (state, event) pair not in the table with IllegalTransitionError', () => {
      const legal = new Set(expected.rows.map((r) => `${r.from}|${r.event}`));
      let checked = 0;
      for (const state of expected.states) {
        for (const event of expected.events) {
          if (legal.has(`${state}|${event}`)) continue;
          checked += 1;
          for (const kind of ACTOR_KINDS) {
            expect(() => assertTransition(machine, state, event, actorOf(kind))).toThrow(
              IllegalTransitionError,
            );
            expect(canTransition(machine, state, event, actorOf(kind))).toBe(false);
          }
        }
      }
      expect(checked).toBe(expected.states.length * expected.events.length - legal.size);
    });

    it('marks exactly the terminal states as terminal', () => {
      for (const state of expected.states) {
        expect(isTerminal(machine, state)).toBe(expected.terminal.includes(state));
      }
    });

    it('property: random event sequences never leave the state set or a terminal state', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...expected.states),
          fc.array(fc.tuple(fc.constantFrom(...expected.events), fc.constantFrom(...ACTOR_KINDS)), {
            maxLength: 40,
          }),
          (start, steps) => {
            let state = start;
            for (const [event, kind] of steps) {
              const before = state;
              try {
                state = assertTransition(machine, state, event, actorOf(kind));
              } catch (e) {
                expect(e).toBeInstanceOf(DomainError);
              }
              expect(expected.states).toContain(state);
              if (isTerminal(machine, before)) {
                expect(state).toBe(before);
              }
            }
          },
        ),
      );
    });
  });
}
