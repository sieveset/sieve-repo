// One behavioural suite for UserRepository, run on the in-memory fake (project core) and on
// Firestore (project core-firestore).
import { describe, expect, it } from 'vitest';
import { UserRepository, type User } from '../features/users';
import { asRoleId, asUserId, instant } from '../shared/domain';
import { CorruptDocumentError } from '../shared/infra/persistence';
import { docRef, type UnitOfWorkDeps } from '../shared/infra/uow';
import { FakeIdGenerator } from './fake-id-generator';
import { FakeLogger } from './fake-logger';
import type { Backend } from './unit-of-work.contract';

const VOLUNTEER: User = {
  id: asUserId('reviewer-volunteer'),
  roles: ['reviewer', 'professional'],
  reviewer: {
    active: true,
    qualifications: [
      { roleId: asRoleId('data-analyst'), tier: 'senior' },
      { roleId: asRoleId('data-engineer'), tier: 'standard' },
    ],
    conflictClientIds: [asUserId('client-1')],
    volunteerAgreement: {
      program: 'pilot',
      termsVersion: '2026-10',
      agreedAt: instant(1_764_712_800_123),
      recordedBy: 'reviewer',
      revokedAt: instant(1_764_799_200_456),
    },
  },
};

const CLIENT: User = { id: asUserId('client-1'), roles: ['client'], reviewer: null };

export function describeUserRepositoryContract(
  backend: string,
  makeBackend: (deps: UnitOfWorkDeps) => Backend,
): void {
  function setup() {
    const { uow, reader } = makeBackend({
      ids: new FakeIdGenerator('uow'),
      logger: new FakeLogger(),
    });
    return { uow, users: new UserRepository({ reader }) };
  }

  describe(`UserRepository contract (${backend})`, () => {
    it('gets back a saved user exactly, reviewer details included', async () => {
      const { uow, users } = setup();

      await uow.run((tx) => {
        users.save(tx, VOLUNTEER);
        return Promise.resolve();
      });

      await expect(users.get(VOLUNTEER.id)).resolves.toEqual(VOLUNTEER);
    });

    it('gets undefined for a user with no document', async () => {
      const { users } = setup();

      await expect(users.get(asUserId('nobody'))).resolves.toBeUndefined();
    });

    it('reads a user inside a unit of work', async () => {
      const { uow, users } = setup();
      await uow.run((tx) => {
        users.save(tx, CLIENT);
        return Promise.resolve();
      });

      await expect(uow.run((tx) => users.get(CLIENT.id, tx))).resolves.toEqual(CLIENT);
    });

    it('replaces the whole user on save, so dropped details are gone', async () => {
      const { uow, users } = setup();
      await uow.run((tx) => {
        users.save(tx, VOLUNTEER);
        return Promise.resolve();
      });

      const withoutReviewing: User = { ...VOLUNTEER, roles: ['professional'], reviewer: null };
      await uow.run((tx) => {
        users.save(tx, withoutReviewing);
        return Promise.resolve();
      });

      await expect(users.get(VOLUNTEER.id)).resolves.toEqual(withoutReviewing);
    });

    it("loads a user's roles, and none for a user with no document", async () => {
      const { uow, users } = setup();
      await uow.run((tx) => {
        users.save(tx, VOLUNTEER);
        return Promise.resolve();
      });

      await expect(users.loadRoles(VOLUNTEER.id)).resolves.toEqual(['reviewer', 'professional']);
      await expect(users.loadRoles(asUserId('nobody'))).resolves.toEqual([]);
    });

    it.each([
      [
        'a legacy users doc (userType, no schemaVersion)',
        { userType: 'candidate', email: 'a@b.c' },
      ],
      ['an unknown role', { schemaVersion: 1, roles: ['admin'], reviewer: null }],
      [
        'an epoch number where a Timestamp belongs',
        {
          schemaVersion: 1,
          roles: ['reviewer'],
          reviewer: {
            active: true,
            qualifications: [],
            conflictClientIds: [],
            volunteerAgreement: {
              program: 'pilot',
              termsVersion: '2026-10',
              agreedAt: 1_764_712_800_123,
              recordedBy: 'reviewer',
              revokedAt: null,
            },
          },
        },
      ],
    ])('refuses to read %s, naming the document', async (_label, stored) => {
      const { uow, users } = setup();
      await uow.run((tx) => {
        tx.set(docRef('users', 'stored-1'), stored);
        return Promise.resolve();
      });

      await expect(users.get(asUserId('stored-1'))).rejects.toThrow(
        expect.objectContaining({ collection: 'users', id: 'stored-1' }),
      );
      await expect(users.loadRoles(asUserId('stored-1'))).rejects.toThrow(CorruptDocumentError);
    });
  });
}
