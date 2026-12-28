/** API client error mapping tests (BUILD-PLAN §10.1). */

import { describe, expect, it } from 'vitest';
import { ApiClient } from '@dreamscape/api-client';
import { ApiError, NetworkError } from '@dreamscape/api-client';

function clientWith(impl: typeof fetch): ApiClient {
  return new ApiClient({ baseUrl: 'https://api.test', fetchImpl: impl });
}

describe('api client error mapping', () => {
  it('maps fetch rejections to NetworkError', async () => {
    const client = clientWith((() => Promise.reject(new TypeError('offline'))) as typeof fetch);
    await expect(client.getJson('/api/v1/cities')).rejects.toBeInstanceOf(NetworkError);
  });

  it('maps HTTP errors to ApiError with status', async () => {
    const client = clientWith(
      (() => Promise.resolve(new Response(null, { status: 404 }))) as typeof fetch,
    );
    await expect(client.getJson('/api/v1/cities/atlantis')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
    });
    await expect(client.getJson('/api/v1/cities/atlantis')).rejects.toBeInstanceOf(ApiError);
  });

  it('returns unwrapped JSON on success', async () => {
    const payload = { data: [{ slug: 'feni' }] };
    const client = clientWith(
      (() =>
        Promise.resolve(
          new Response(JSON.stringify(payload), { status: 200 }),
        )) as typeof fetch,
    );
    await expect(client.getJson('/api/v1/cities')).resolves.toEqual(payload);
  });
});
