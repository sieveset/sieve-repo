import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CorruptDocumentError, parseDoc } from './parse-doc';

const jobSchema = z.object({ title: z.string(), seats: z.number().int() });

describe('parseDoc', () => {
  it('returns the parsed value of a document that matches the schema', () => {
    expect(parseDoc('jobs', 'job-1', jobSchema, { title: 'Data Analyst', seats: 3 })).toEqual({
      title: 'Data Analyst',
      seats: 3,
    });
  });

  it('throws CorruptDocumentError naming the collection, the id and every mismatched field', () => {
    const parse = () => parseDoc('jobs', 'job-1', jobSchema, { title: 7, seats: 2.5 });

    expect(parse).toThrow(CorruptDocumentError);
    expect(parse).toThrow(
      expect.objectContaining({
        collection: 'jobs',
        id: 'job-1',
        issues: [
          expect.objectContaining({ path: 'title' }),
          expect.objectContaining({ path: 'seats' }),
        ],
      }),
    );
  });
});
