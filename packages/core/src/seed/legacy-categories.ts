// LEGACY — replaced by issue 16, which overwrites the same ids through its categories repository.
// Until then categories have no repository, so this is the only seed module that writes documents
// itself. They have no schemaVersion: the legacy pages read and edit them.
import { docRef } from '../shared/infra/uow';
import { resetDocuments, type SeedDocumentsDeps } from './documents';
import type { SeedChange } from './report';

interface LegacyCategory {
  readonly id: string;
  readonly name: string;
  readonly subcategories: readonly { readonly name: string; readonly skills: readonly string[] }[];
}

/** The labels of the assessment framework (docs/feature_docs/sieve_reviewer_assessment_framework_v1.md). */
const CATEGORIES: readonly LegacyCategory[] = [
  {
    id: 'seed-category-software-engineering',
    name: 'Software Engineering',
    subcategories: [
      { name: 'Full Stack Development', skills: ['TypeScript', 'React', 'Node.js', 'SQL'] },
      { name: 'Front-End Development', skills: ['React', 'CSS', 'Web Accessibility'] },
      { name: 'Back-End Development', skills: ['Node.js', 'REST APIs', 'PostgreSQL'] },
    ],
  },
  {
    id: 'seed-category-cybersecurity',
    name: 'Cybersecurity',
    subcategories: [
      { name: 'Penetration Testing', skills: ['Burp Suite', 'Metasploit', 'Nmap'] },
      { name: 'Vulnerability Assessment', skills: ['Nessus', 'OWASP Top 10', 'CVSS'] },
    ],
  },
  {
    id: 'seed-category-data-science',
    name: 'Data Science',
    subcategories: [
      { name: 'Machine Learning', skills: ['Python', 'scikit-learn', 'PyTorch'] },
      { name: 'Data Analysis', skills: ['SQL', 'Python', 'Statistics', 'Data Visualization'] },
    ],
  },
];

export function seedLegacyCategories(deps: SeedDocumentsDeps): Promise<SeedChange[]> {
  const documents = CATEGORIES.map(({ id, ...data }) => ({ ref: docRef('categories', id), data }));
  return resetDocuments(
    deps,
    documents.map(({ ref }) => ref),
    (tx) => {
      for (const { ref, data } of documents) tx.set(ref, data);
    },
  );
}
