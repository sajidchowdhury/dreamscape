import type { ApiResult, City } from '@dreamscape/shared-types';
import type { ApiClient } from './client';

export async function getCities(client: ApiClient): Promise<City[]> {
  const result = await client.getJson<ApiResult<City[]>>('/api/v1/cities');

  return result.data;
}

export async function getCity(client: ApiClient, slug: string): Promise<City> {
  const result = await client.getJson<ApiResult<City>>(`/api/v1/cities/${encodeURIComponent(slug)}`);

  return result.data;
}
