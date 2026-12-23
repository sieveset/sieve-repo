import type { Role, UserId } from '../../../shared/domain';
import { docRef, type DocRef, type DocumentReader, type Tx } from '../../../shared/infra/uow';
import type { User } from '../domain';
import { USERS, userFromDoc, userToDoc } from './users.mapper';

export interface UserRepositoryDeps {
  readonly reader: DocumentReader;
}

/** The users collection: one document per Firebase Auth uid. */
export class UserRepository {
  constructor(private readonly deps: UserRepositoryDeps) {}

  /** The user, or undefined when they have no users document. CorruptDocumentError if it doesn't parse. */
  async get(id: UserId, tx?: Tx): Promise<User | undefined> {
    const data = await (tx ?? this.deps.reader).get(userRef(id));
    return data === undefined ? undefined : userFromDoc(id, data);
  }

  /** The user's Roles for the Principal; none when they have no users document yet. */
  async loadRoles(id: UserId): Promise<readonly Role[]> {
    return (await this.get(id))?.roles ?? [];
  }

  /** Stages a write that replaces the user's whole document. */
  save(tx: Tx, user: User): void {
    tx.set(userRef(user.id), userToDoc(user));
  }
}

function userRef(id: UserId): DocRef {
  return docRef(USERS, id);
}
