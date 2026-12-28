import type { ApiResult, PropertySummary } from '@dreamscape/shared-types';
import type { ApiClient } from './client';

export async function getCityProperties(client: ApiClient, slug: string): Promise<PropertySummary[]> {
  const result = await client.getJson<ApiResult<PropertySummary[]>>(
    `/api/v1/cities/${encodeURIComponent(slug)}/properties`,
  );

  return result.data;
}

export async function getProperty(client: ApiClient, id: number): Promise<PropertySummary> {
  const result = await client.getJson<ApiResult<PropertySummary>>(
    `/api/v1/properties/${encodeURIComponent(String(id))}`,
  );

  return result.data;
}
