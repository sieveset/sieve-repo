import { describe, expect, it } from 'vitest';
import { asUserId } from '../../domain';
import { FirebaseRecipientDirectory } from './firebase-recipient-directory';
import { RecipientUnavailableError } from './recipient-directory';

describe('FirebaseRecipientDirectory', () => {
  it('reports any failure other than a missing User as unavailable', async () => {
    const outage = Object.assign(new Error('Error while making request: ECONNRESET'), {
      code: 'app/network-error',
    });
    const directory = new FirebaseRecipientDirectory({ getUser: () => Promise.reject(outage) });

    await expect(directory.find(asUserId('ada'))).rejects.toThrow(RecipientUnavailableError);
  });
});
