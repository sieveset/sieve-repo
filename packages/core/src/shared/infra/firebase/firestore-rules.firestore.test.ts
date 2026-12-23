// What a browser may do to Firestore (issue 02 task 5). The Admin SDK seeds the data: it bypasses the rules.
import {
  assertFails,
  assertSucceeds,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { clearFirestore, emulatorFirestore } from '../../../test-support/firestore-emulator';
import {
  admin,
  rulesEnvironment,
  signedInAs,
  unverifiedAdmin,
} from '../../../test-support/rules-emulator';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await rulesEnvironment();
});
beforeEach(clearFirestore);
afterAll(() => env.cleanup());

/** The library types its Firestore as the old namespaced API; the modular functions accept it too. */
const dbOf = (context: RulesTestContext): Firestore => context.firestore() as unknown as Firestore;
const asAnonymous = (): Firestore => dbOf(env.unauthenticatedContext());
const as = (uid: string): Firestore => dbOf(signedInAs(env, uid));
const asAdmin = (): Firestore => dbOf(admin(env));
const asUnverifiedAdmin = (): Firestore => dbOf(unverifiedAdmin(env));

const EVERYONE: [string, () => Firestore][] = [
  ['an anonymous visitor', asAnonymous],
  ['a signed-in user', () => as('someone')],
  ['an admin', asAdmin],
  ['an admin with an unverified email', asUnverifiedAdmin],
];

async function seed(path: string, data: Record<string, unknown>): Promise<void> {
  await emulatorFirestore().doc(path).set(data);
}

describe('collections without a rules block', () => {
  describe.each([
    'testSessions',
    'reviews',
    'notifications',
    'careers',
    'settings',
    'conversations',
    'calls',
    'platformSettings',
    'pricingSchedules',
    'anyNewCollection',
  ])('%s', (name) => {
    it.each(EVERYONE)('refuses every read and write by %s', async (_caller, dbFor) => {
      await seed(`${name}/existing`, { userId: 'someone', status: 'open' });
      const db = dbFor();

      await assertFails(getDoc(doc(db, name, 'existing')));
      await assertFails(getDocs(collection(db, name)));
      await assertFails(setDoc(doc(db, name, 'new'), { userId: 'someone' }));
      await assertFails(updateDoc(doc(db, name, 'existing'), { status: 'closed' }));
      await assertFails(deleteDoc(doc(db, name, 'existing')));
    });
  });
});

describe('categories, testimonials and content', () => {
  beforeEach(async () => {
    await seed('categories/design', { name: 'Design', subcategories: [] });
    await seed('testimonials/first', { quote: 'Great', createdAt: new Date(1) });
    await seed('content/privacy-policy', { content: 'We keep little.' });
  });

  it.each(EVERYONE)(
    'are readable by %s, with the queries the pages run',
    async (_caller, dbFor) => {
      const db = dbFor();

      await assertSucceeds(getDocs(collection(db, 'categories')));
      await assertSucceeds(
        getDocs(query(collection(db, 'categories'), where('name', '==', 'Design'))),
      );
      await assertSucceeds(
        getDocs(query(collection(db, 'categories'), where('name', 'in', ['Design', 'Data']))),
      );
      await assertSucceeds(
        getDocs(query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'), limit(6))),
      );
      await assertSucceeds(getDoc(doc(db, 'content', 'privacy-policy')));
      await assertSucceeds(getDoc(doc(db, 'content', 'not-written-yet')));
    },
  );

  describe.each(['categories/design', 'testimonials/first', 'content/privacy-policy'])(
    '%s',
    (path) => {
      it('can be created, edited and deleted by an admin', async () => {
        const db = asAdmin();

        await assertSucceeds(setDoc(doc(db, `${path}-new`), { name: 'New' }));
        await assertSucceeds(updateDoc(doc(db, path), { name: 'Edited' }));
        await assertSucceeds(deleteDoc(doc(db, path)));
      });

      it.each(EVERYONE.filter(([caller]) => caller !== 'an admin'))(
        'cannot be changed by %s',
        async (_caller, dbFor) => {
          const db = dbFor();

          await assertFails(setDoc(doc(db, `${path}-new`), { name: 'New' }));
          await assertFails(updateDoc(doc(db, path), { name: 'Edited' }));
          await assertFails(deleteDoc(doc(db, path)));
        },
      );
    },
  );
});

describe('posts', () => {
  beforeEach(async () => {
    await seed('posts/published', { status: 'published', title: 'Out', createdAt: new Date(1) });
    await seed('posts/draft', { status: 'draft', title: 'Not yet', createdAt: new Date(2) });
  });

  it.each(EVERYONE)('let %s read published posts, with the pages’ queries', async (_c, dbFor) => {
    const published = query(
      collection(dbFor(), 'posts'),
      where('status', '==', 'published'),
      orderBy('createdAt', 'desc'),
    );

    await assertSucceeds(getDocs(published));
    await assertSucceeds(getDocs(query(published, limit(4))));
    await assertSucceeds(getDoc(doc(dbFor(), 'posts', 'published')));
  });

  it.each(EVERYONE.filter(([caller]) => caller !== 'an admin'))(
    'hide drafts from %s, who cannot write either',
    async (_caller, dbFor) => {
      const db = dbFor();

      await assertFails(getDoc(doc(db, 'posts', 'draft')));
      await assertFails(getDocs(collection(db, 'posts')));
      await assertFails(setDoc(doc(db, 'posts', 'new'), { status: 'published' }));
      await assertFails(updateDoc(doc(db, 'posts', 'published'), { readCount: 1 }));
      await assertFails(deleteDoc(doc(db, 'posts', 'published')));
    },
  );

  it('are fully managed by an admin, drafts included', async () => {
    const db = asAdmin();

    await assertSucceeds(getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'))));
    await assertSucceeds(setDoc(doc(db, 'posts', 'new'), { status: 'draft' }));
    await assertSucceeds(updateDoc(doc(db, 'posts', 'draft'), { status: 'published' }));
    await assertSucceeds(deleteDoc(doc(db, 'posts', 'published')));
  });
});

// The browser reads its own documents and never writes any of these, admins included.
describe.each([
  {
    name: 'transactions',
    ownerField: 'userId',
    ownQueries: (db: Firestore, uid: string) => {
      const own = query(collection(db, 'transactions'), where('userId', '==', uid));
      return [
        query(own, orderBy('date', 'desc')),
        query(own, orderBy('date', 'desc'), limit(10)),
        query(own, where('type', '==', 'review_fee')),
        query(own, where('type', 'in', ['payment', 'commitment_fee'])),
      ];
    },
    adminQueries: (db: Firestore) => [
      query(collection(db, 'transactions'), orderBy('date', 'desc')),
      query(collection(db, 'transactions'), where('type', 'in', ['payment', 'commitment_fee'])),
    ],
    write: { amount: 100 },
  },
  {
    name: 'applications',
    ownerField: 'userId',
    ownQueries: (db: Firestore, uid: string) => {
      const own = query(collection(db, 'applications'), where('userId', '==', uid));
      return [
        own,
        query(own, orderBy('appliedAt', 'desc'), limit(5)),
        query(own, where('status', '==', 'completed')),
        query(own, where('status', 'in', ['shortlisted', 'hired', 'under-review'])),
        query(
          collection(db, 'applications'),
          where('jobId', '==', 'job'),
          where('userId', '==', uid),
        ),
      ];
    },
    adminQueries: (db: Firestore) => [
      collection(db, 'applications'),
      query(
        collection(db, 'applications'),
        where('jobId', '==', 'job'),
        where('status', 'not-in', ['rejected', 'withdrawn']),
      ),
    ],
    write: { status: 'shortlisted', reviews: [{ reviewerId: 'owner', overallScore: 100 }] },
  },
  {
    name: 'reviewAssignments',
    ownerField: 'reviewerId',
    ownQueries: (db: Firestore, uid: string) => {
      const own = query(collection(db, 'reviewAssignments'), where('reviewerId', '==', uid));
      return [own, query(own, limit(5)), query(own, where('status', '==', 'Completed'))];
    },
    adminQueries: (db: Firestore) => [
      query(collection(db, 'reviewAssignments'), where('jobId', '==', 'job')),
      query(
        collection(db, 'reviewAssignments'),
        where('reviewerId', '==', 'owner'),
        orderBy('assignedAt', 'desc'),
      ),
    ],
    write: { status: 'Completed' },
  },
])('$name', ({ name, ownerField, ownQueries, adminQueries, write }) => {
  beforeEach(async () => {
    await seed('jobs/job', { clientId: 'client', status: 'open' });
    await seed(`${name}/owned`, {
      [ownerField]: 'owner',
      jobId: 'job',
      status: 'under-review',
      type: 'payment',
      date: new Date(1),
      appliedAt: new Date(1),
      assignedAt: new Date(1),
    });
  });

  it('are readable and countable by their owner, with the queries the pages run', async () => {
    const db = as('owner');

    await assertSucceeds(getDoc(doc(db, name, 'owned')));
    for (const own of ownQueries(db, 'owner')) {
      await assertSucceeds(getDocs(own));
      await assertSucceeds(getCountFromServer(own));
    }
  });

  it('are all readable and countable by an admin', async () => {
    const db = asAdmin();

    await assertSucceeds(getDoc(doc(db, name, 'owned')));
    for (const all of adminQueries(db)) {
      await assertSucceeds(getDocs(all));
      await assertSucceeds(getCountFromServer(all));
    }
  });

  it.each([
    ['an anonymous visitor', asAnonymous],
    ['another user', () => as('someone')],
    ['the job’s Client', () => as('client')],
    ['an admin with an unverified email', asUnverifiedAdmin],
  ])('are hidden from %s', async (_caller, dbFor) => {
    const db = dbFor();

    await assertFails(getDoc(doc(db, name, 'owned')));
    await assertFails(getDocs(collection(db, name)));
    await assertFails(getDocs(query(collection(db, name), where('jobId', '==', 'job'))));
    await assertFails(getDocs(query(collection(db, name), where(ownerField, '==', 'owner'))));
    await assertFails(getDocs(collectionGroup(db, name)));
  });

  it.each([
    ['an anonymous visitor', asAnonymous],
    ['their owner', () => as('owner')],
    ['another user', () => as('someone')],
    ['the job’s Client', () => as('client')],
    ['an admin', asAdmin],
  ])('cannot be created, changed or deleted by %s', async (_caller, dbFor) => {
    const db = dbFor();

    await assertFails(setDoc(doc(db, name, 'new'), { [ownerField]: 'owner', jobId: 'job' }));
    await assertFails(updateDoc(doc(db, name, 'owned'), write));
    await assertFails(deleteDoc(doc(db, name, 'owned')));
  });
});

describe('jobs', () => {
  /** What the post-job wizard saves. */
  const draft = {
    title: 'Data analyst',
    categories: { main: 'Data', sub: ['Analysis'] },
    skills: ['SQL'],
    scope: { size: 'Small', description: 'One report', duration: '1 month' },
    budget: { type: 'fixed', from: '', to: '', fixedPrice: '1000' },
    description: 'Find out why',
    attachmentName: null,
    clientId: 'client',
    status: 'draft',
    slug: 'data-analyst-1',
    createdAt: new Date(1),
  };

  beforeEach(async () => {
    await seed('jobs/draft', draft);
    await seed('jobs/open', { ...draft, status: 'open', slug: 'data-analyst-2' });
    await seed('jobs/new-shaped', { ...draft, schemaVersion: 1 });
  });

  describe('reading', () => {
    it.each(EVERYONE)('lets %s read open jobs, with the pages’ queries', async (_c, dbFor) => {
      const open = query(collection(dbFor(), 'jobs'), where('status', '==', 'open'));

      await assertSucceeds(getDoc(doc(dbFor(), 'jobs', 'open')));
      await assertSucceeds(getDocs(open));
      await assertSucceeds(getDocs(query(open, limit(3))));
      await assertSucceeds(getDocs(query(open, where('slug', '==', 'data-analyst-2'), limit(1))));
    });

    it('lets the Client read all their own jobs, with the pages’ queries', async () => {
      const db = as('client');
      const own = query(collection(db, 'jobs'), where('clientId', '==', 'client'));

      await assertSucceeds(getDoc(doc(db, 'jobs', 'draft')));
      await assertSucceeds(getDocs(own));
      await assertSucceeds(getDocs(query(own, orderBy('createdAt', 'desc'), limit(4))));
    });

    it('lets an admin read every job', async () => {
      const db = asAdmin();

      await assertSucceeds(getDoc(doc(db, 'jobs', 'draft')));
      await assertSucceeds(getDocs(collection(db, 'jobs')));
    });

    it.each([
      ['an anonymous visitor', asAnonymous],
      ['another Client', () => as('another-client')],
      ['an admin with an unverified email', asUnverifiedAdmin],
    ])('hides drafts from %s', async (_caller, dbFor) => {
      const db = dbFor();

      await assertFails(getDoc(doc(db, 'jobs', 'draft')));
      await assertFails(getDocs(collection(db, 'jobs')));
      await assertFails(getDocs(query(collection(db, 'jobs'), where('slug', '==', draft.slug))));
      await assertFails(getDocs(query(collection(db, 'jobs'), where('clientId', '==', 'client'))));
    });
  });

  describe('writing', () => {
    it('lets a Client create a draft, edit it and delete it', async () => {
      const db = as('client');

      await assertSucceeds(
        addDoc(collection(db, 'jobs'), { ...draft, createdAt: serverTimestamp() }),
      );
      // The wizard saves the whole draft back.
      await assertSucceeds(
        updateDoc(doc(db, 'jobs', 'draft'), { ...draft, title: 'Senior data analyst' }),
      );
      await assertSucceeds(deleteDoc(doc(db, 'jobs', 'draft')));
    });

    it.each([
      ['for another Client', { clientId: 'another-client' }],
      ['already published', { status: 'open' }],
      ['in the new shape', { schemaVersion: 1 }],
      ['with a field the wizard does not save', { offerAmount: 1_000_000 }],
      ['with a creation date that is not a timestamp', { createdAt: 'x' }],
      ['with no creation date', { createdAt: null }],
      ['with a title that is not text', { title: 1 }],
      ['with no title', { title: null }],
    ])('refuses a new job %s', async (_why, change) => {
      await assertFails(addDoc(collection(as('client'), 'jobs'), { ...draft, ...change }));
    });

    it.each([
      ['publish it', { status: 'open' }],
      ['hand it to another Client', { clientId: 'another-client' }],
      ['change its link', { slug: 'another-job' }],
      ['change its creation date', { createdAt: new Date(2) }],
      ['turn it into a new-shaped job', { schemaVersion: 1 }],
      ['add a field the wizard does not save', { offerAmount: 1_000_000 }],
      ['replace its title with something that is not text', { title: { text: 'Data analyst' } }],
      ['remove its title', { title: deleteField() }],
    ])('does not let a Client %s by editing their draft', async (_what, change) => {
      await assertFails(updateDoc(doc(as('client'), 'jobs', 'draft'), change));
    });

    it.each(['open', 'new-shaped'])(
      'does not let a Client edit or delete their %s job',
      async (id) => {
        await assertFails(updateDoc(doc(as('client'), 'jobs', id), { title: 'Edited' }));
        await assertFails(deleteDoc(doc(as('client'), 'jobs', id)));
      },
    );

    it.each([
      ['an anonymous visitor', asAnonymous],
      ['another Client', () => as('another-client')],
      ['an admin with an unverified email', asUnverifiedAdmin],
    ])('refuses every write to a Client’s job by %s', async (_caller, dbFor) => {
      const db = dbFor();

      await assertFails(addDoc(collection(db, 'jobs'), draft));
      await assertFails(updateDoc(doc(db, 'jobs', 'draft'), { title: 'Edited' }));
      await assertFails(deleteDoc(doc(db, 'jobs', 'draft')));
      await assertFails(deleteDoc(doc(db, 'jobs', 'open')));
    });

    it('lets an admin delete a legacy job, but not edit it', async () => {
      const db = asAdmin();

      await assertFails(updateDoc(doc(db, 'jobs', 'open'), { status: 'closed' }));
      await assertSucceeds(deleteDoc(doc(db, 'jobs', 'open')));
    });

    it('does not let an admin edit or delete a new-shaped job', async () => {
      const db = asAdmin();

      await assertFails(updateDoc(doc(db, 'jobs', 'new-shaped'), { title: 'Edited' }));
      await assertFails(deleteDoc(doc(db, 'jobs', 'new-shaped')));
    });
  });
});

describe('users', () => {
  /** What the signup page saves. */
  const signup = {
    uid: 'owner',
    name: 'Ada',
    email: 'ada@sieve.test',
    country: 'Ireland',
    phone: '+353 1 234 5678',
    userType: 'reviewer',
    profileCompleted: false,
    createdAt: new Date(1),
  };
  /** A legacy user the server has already written to. */
  const legacyUser = { ...signup, walletBalance: 50, stripeAccountId: 'acct_1', totalCompleted: 3 };

  beforeEach(async () => {
    await seed('users/owner', legacyUser);
    await seed('users/new-shaped', { schemaVersion: 1, roles: ['reviewer'], reviewer: null });
  });

  describe('reading', () => {
    it('lets a user read their own document, even before it exists', async () => {
      await assertSucceeds(getDoc(doc(as('owner'), 'users', 'owner')));
      await assertSucceeds(getDoc(doc(as('new-shaped'), 'users', 'new-shaped')));
      await assertSucceeds(getDoc(doc(as('just-signed-up'), 'users', 'just-signed-up')));
    });

    it('lets an admin read and list everyone, with the pages’ queries', async () => {
      const db = asAdmin();
      const users = collection(db, 'users');

      await assertSucceeds(getDoc(doc(db, 'users', 'owner')));
      await assertSucceeds(getDocs(users));
      await assertSucceeds(getDocs(query(users, where('userType', '==', 'reviewer'))));
      await assertSucceeds(
        getDocs(query(users, where(documentId(), 'in', ['owner', 'new-shaped']))),
      );
    });

    it.each([
      ['an anonymous visitor', asAnonymous],
      ['another user', () => as('someone')],
      ['an admin with an unverified email', asUnverifiedAdmin],
    ])('hides everyone from %s', async (_caller, dbFor) => {
      const db = dbFor();

      await assertFails(getDoc(doc(db, 'users', 'owner')));
      await assertFails(getDoc(doc(db, 'users', 'new-shaped')));
      await assertFails(getDocs(collection(db, 'users')));
      await assertFails(
        getDocs(query(collection(db, 'users'), where('phone', '==', signup.phone))),
      );
    });

    it('does not let a user list, not even themselves', async () => {
      const users = collection(as('owner'), 'users');

      await assertFails(getDocs(users));
      await assertFails(getDocs(query(users, where('uid', '==', 'owner'))));
    });
  });

  /** Fields only the server may write: they grant a Role, move money or feed reliability. */
  const SERVER_FIELDS: [string, unknown][] = [
    ['schemaVersion', 1],
    ['roles', ['reviewer']],
    ['reviewer', { active: true, qualifications: [{ roleId: 'role', tier: 'senior' }] }],
    ['walletBalance', 1_000_000],
    ['stripeAccountId', 'acct_attacker'],
    ['stripeCustomerId', 'cus_attacker'],
    ['payoutMethods', { paypal: { email: 'attacker@sieve.test', connected: true } }],
    ['paymentMethods', []],
    ['totalJoined', 100],
    ['totalCompleted', 100],
    ['consensusHits', 100],
    ['missedDeadlines', 0],
  ];

  describe('the owner', () => {
    it('can sign up', async () => {
      await assertSucceeds(
        setDoc(doc(as('newcomer'), 'users', 'newcomer'), { ...signup, uid: 'newcomer' }),
      );
    });

    it('can sign up with a Google account that has no display name', async () => {
      await assertSucceeds(
        setDoc(doc(as('newcomer'), 'users', 'newcomer'), {
          ...signup,
          uid: 'newcomer',
          name: null,
        }),
      );
    });

    it('can start onboarding before anything else is saved', async () => {
      await assertSucceeds(
        setDoc(
          doc(as('newcomer'), 'users', 'newcomer'),
          { bio: 'I find out why.', onboardingStep: 2 },
          { merge: true },
        ),
      );
    });

    // The admin lists read these from every user, so one bad value would break the list for everyone.
    it.each<[string, unknown]>([
      ['createdAt', 'x'],
      ['createdAt', null],
      ['name', 1],
      ['email', { address: 'ada@sieve.test' }],
      ['userType', ['client']],
      ['companyDetails', 'Ada Ltd'],
      ['companyDetails', { name: 1 }],
    ])('cannot save a %s of the wrong type: %j', async (field, value) => {
      await assertFails(
        setDoc(doc(as('newcomer'), 'users', 'newcomer'), { ...signup, [field]: value }),
      );
      await assertFails(updateDoc(doc(as('owner'), 'users', 'owner'), { [field]: value }));
    });

    it('can save every part of their profile', async () => {
      await assertSucceeds(
        updateDoc(doc(as('owner'), 'users', 'owner'), {
          name: 'Ada L.',
          country: 'France',
          phone: '+33 1 23 45 67 89',
          userType: 'client',
          profileCompleted: true,
          onboardingStep: 12,
          profession: 'Data Analysis',
          experienceLevel: 'expert',
          serviceOfferings: { Data: ['Analysis'] },
          skills: [{ name: 'SQL', experience: '5 years' }],
          bio: 'I find out why.',
          languages: [{ language: 'English', proficiency: 'Native' }],
          personalDetails: { cityState: 'Dublin', dob: new Date(1) },
          cv: { workExperience: [] },
          portfolio: [{ type: 'link', value: 'https://sieve.test' }],
          companyDetails: { name: 'Ada Ltd' },
          notificationSettings: { email: true },
        }),
      );
    });

    it('can submit their reviewer application: no status becomes Pending', async () => {
      await assertSucceeds(
        setDoc(
          doc(as('owner'), 'users', 'owner'),
          { onboardingStep: 13, profileCompleted: true, status: 'Pending' },
          { merge: true },
        ),
      );
    });

    it.each(SERVER_FIELDS)('cannot sign up with %s', async (field, value) => {
      await assertFails(
        setDoc(doc(as('newcomer'), 'users', 'newcomer'), { ...signup, [field]: value }),
      );
    });

    it.each(SERVER_FIELDS)('cannot set %s on their document', async (field, value) => {
      await assertFails(updateDoc(doc(as('owner'), 'users', 'owner'), { [field]: value }));
    });

    it('cannot remove a field the server wrote, by deleting it or replacing the document', async () => {
      const own = doc(as('owner'), 'users', 'owner');

      await assertFails(updateDoc(own, { totalCompleted: deleteField() }));
      await assertFails(setDoc(own, signup));
    });

    it.each(['Active', 'Suspended'])('cannot give themselves the status %s', async (status) => {
      await assertFails(setDoc(doc(as('newcomer'), 'users', 'newcomer'), { ...signup, status }));
      await assertFails(updateDoc(doc(as('owner'), 'users', 'owner'), { status }));
    });

    it.each(['Suspended', 'Pending', 'Active'])(
      'cannot change or remove a status once it is %s, but can still save their profile',
      async (status) => {
        await seed('users/owner', { ...legacyUser, status });
        const own = doc(as('owner'), 'users', 'owner');

        for (const other of ['Suspended', 'Pending', 'Active'].filter((s) => s !== status)) {
          await assertFails(updateDoc(own, { status: other }));
        }
        await assertFails(updateDoc(own, { status: deleteField() }));
        await assertSucceeds(updateDoc(own, { bio: 'Still me.' }));
      },
    );

    it('cannot delete their document', async () => {
      await assertFails(deleteDoc(doc(as('owner'), 'users', 'owner')));
    });
  });

  describe('an admin', () => {
    it('can change a legacy user’s status, and delete them', async () => {
      const user = doc(asAdmin(), 'users', 'owner');

      await assertSucceeds(updateDoc(user, { status: 'Suspended' }));
      await assertSucceeds(updateDoc(user, { status: 'Active' }));
      await assertSucceeds(deleteDoc(user));
    });

    it('can still suspend a user whose profile already holds a bad value', async () => {
      await seed('users/owner', { ...legacyUser, createdAt: 'x', name: 1 });

      await assertSucceeds(updateDoc(doc(asAdmin(), 'users', 'owner'), { status: 'Suspended' }));
    });

    it.each<[string, unknown]>([...SERVER_FIELDS, ['name', 'Someone else']])(
      'cannot change %s',
      async (field, value) => {
        const user = doc(asAdmin(), 'users', 'owner');

        await assertFails(updateDoc(user, { [field]: value }));
        await assertFails(updateDoc(user, { status: 'Active', [field]: value }));
      },
    );
  });

  it.each([
    ['its owner', () => as('new-shaped')],
    ['another user', () => as('someone')],
    ['an admin', asAdmin],
  ])('a new-shaped document cannot be changed or deleted by %s', async (_caller, dbFor) => {
    const user = doc(dbFor(), 'users', 'new-shaped');

    await assertFails(updateDoc(user, { status: 'Pending' }));
    await assertFails(updateDoc(user, { bio: 'Hello' }));
    await assertFails(updateDoc(user, { schemaVersion: deleteField() }));
    await assertFails(setDoc(user, signup));
    await assertFails(deleteDoc(user));
  });

  it.each([
    ['an anonymous visitor', asAnonymous],
    ['another user', () => as('someone')],
    ['an admin with an unverified email', asUnverifiedAdmin],
  ])('a user’s document cannot be created, changed or deleted by %s', async (_caller, dbFor) => {
    const db = dbFor();

    await assertFails(setDoc(doc(db, 'users', 'newcomer'), signup));
    await assertFails(updateDoc(doc(db, 'users', 'owner'), { bio: 'Not me' }));
    await assertFails(updateDoc(doc(db, 'users', 'owner'), { status: 'Suspended' }));
    await assertFails(deleteDoc(doc(db, 'users', 'owner')));
  });
});
