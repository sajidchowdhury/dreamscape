import type { ApiResult, Poi } from '@dreamscape/shared-types';
import type { ApiClient } from './client';

export async function getCityPois(client: ApiClient, slug: string): Promise<Poi[]> {
  const result = await client.getJson<ApiResult<Poi[]>>(
    `/api/v1/cities/${encodeURIComponent(slug)}/pois`,
  );

  return result.data;
}
