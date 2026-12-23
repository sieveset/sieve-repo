import type { Actor, ActorKind } from './actor';
import { ActorNotAllowedError, IllegalTransitionError, InvariantViolationError } from './errors';
import type { UserId } from './ids';

/** One row of a transition table: firing `event` in any `from` state moves to `to`. */
export interface TransitionRow<S extends string, E extends string> {
  readonly from: readonly S[];
  readonly event: E;
  readonly to: S;
  readonly actors: readonly ActorKind[];
}

export interface Machine<S extends string, E extends string> {
  readonly name: string;
  readonly states: readonly S[];
  readonly events: readonly E[];
  readonly terminal: readonly S[];
  readonly transitions: readonly TransitionRow<S, E>[];
}

/**
 * Validates a machine definition and returns it unchanged. Throws InvariantViolationError when:
 * a state or event is listed twice; a row references an unknown state/event; a row has no
 * actors or no `from` states; two rows share the same (from, event) pair; a terminal state is
 * unknown; or a terminal state has an outgoing row to a different state.
 */
export function defineMachine<S extends string, E extends string>(
  definition: Machine<S, E>,
): Machine<S, E> {
  const { name, states, events, terminal, transitions } = definition;
  if (new Set(states).size !== states.length) {
    throw new InvariantViolationError(`${name}:duplicate-state`);
  }
  if (new Set(events).size !== events.length) {
    throw new InvariantViolationError(`${name}:duplicate-event`);
  }
  for (const state of terminal) {
    if (!states.includes(state)) {
      throw new InvariantViolationError(`${name}:unknown-terminal-state:${state}`);
    }
  }
  const seen = new Set<string>();
  for (const row of transitions) {
    if (!events.includes(row.event)) {
      throw new InvariantViolationError(`${name}:unknown-event:${row.event}`);
    }
    if (!states.includes(row.to)) {
      throw new InvariantViolationError(`${name}:unknown-state:${row.to}`);
    }
    if (row.actors.length === 0) {
      throw new InvariantViolationError(`${name}:row-without-actors:${row.event}`);
    }
    if (row.from.length === 0) {
      throw new InvariantViolationError(`${name}:row-without-from:${row.event}`);
    }
    for (const from of row.from) {
      if (!states.includes(from)) {
        throw new InvariantViolationError(`${name}:unknown-state:${from}`);
      }
      const key = `${from}\u0000${row.event}`;
      if (seen.has(key)) {
        throw new InvariantViolationError(`${name}:duplicate-transition:${from}:${row.event}`);
      }
      seen.add(key);
      if (terminal.includes(from) && row.to !== from) {
        throw new InvariantViolationError(`${name}:terminal-state-has-exit:${from}`);
      }
    }
  }
  return definition;
}

export function findTransition<S extends string, E extends string>(
  machine: Machine<S, E>,
  from: S,
  event: NoInfer<E>,
): TransitionRow<S, E> | undefined {
  return machine.transitions.find((row) => row.event === event && row.from.includes(from));
}

/**
 * Returns the target state for (from, event) or throws:
 * IllegalTransitionError when no row matches; ActorNotAllowedError when the actor's kind is not listed.
 */
export function assertTransition<S extends string, E extends string>(
  machine: Machine<S, E>,
  from: S,
  event: NoInfer<E>,
  actor: Actor,
): S {
  const row = findTransition(machine, from, event);
  if (row === undefined) {
    throw new IllegalTransitionError(machine.name, from, event);
  }
  if (!row.actors.includes(actor.kind)) {
    throw new ActorNotAllowedError(machine.name, event, actor.kind, 'actor-kind');
  }
  return row.to;
}

export function canTransition<S extends string, E extends string>(
  machine: Machine<S, E>,
  from: S,
  event: NoInfer<E>,
  actor: Actor,
): boolean {
  const row = findTransition(machine, from, event);
  return row?.actors.includes(actor.kind) === true;
}

export function isTerminal<S extends string, E extends string>(
  machine: Machine<S, E>,
  state: S,
): boolean {
  return machine.terminal.includes(state);
}

/** Throws ActorNotAllowedError(reason 'not-owner') unless `isOwner` is true. */
export function assertOwner<S extends string, E extends string>(
  isOwner: boolean,
  machine: Machine<S, E>,
  event: NoInfer<E>,
  actor: Actor,
): void {
  if (!isOwner) {
    throw new ActorNotAllowedError(machine.name, event, actor.kind, 'not-owner');
  }
}

/**
 * Actor check for a command outside the transition table (create, edit, report); `command` takes the
 * place of the event in the error. Throws ActorNotAllowedError: 'actor-kind' unless the actor's kind is
 * in `allowed`; then 'not-owner' when `ownerId` is given and the actor is not that user. Narrows
 * `actor.kind` to `allowed` afterwards.
 */
export function assertCommandActor<S extends string, E extends string, K extends ActorKind>(
  machine: Machine<S, E>,
  command: string,
  actor: Actor,
  allowed: readonly K[],
  ownerId: UserId | null = null,
): asserts actor is Actor & { readonly kind: K } {
  if (!(allowed as readonly ActorKind[]).includes(actor.kind)) {
    throw new ActorNotAllowedError(machine.name, command, actor.kind, 'actor-kind');
  }
  if (ownerId !== null && actor.userId !== ownerId) {
    throw new ActorNotAllowedError(machine.name, command, actor.kind, 'not-owner');
  }
}
