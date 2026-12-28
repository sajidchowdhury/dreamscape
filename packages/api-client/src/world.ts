import type { ApiResult, WorldConfig } from '@dreamscape/shared-types';
import type { ApiClient } from './client';

export async function getWorldConfig(client: ApiClient): Promise<WorldConfig> {
  const result = await client.getJson<ApiResult<WorldConfig>>('/api/v1/world/config');

  return result.data;
}
