import {
  ApiClient,
  getCities as fetchCities,
  getCity as fetchCity,
  getWorldConfig as fetchWorldConfig,
} from '@dreamscape/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const client = new ApiClient({ baseUrl });

export function getCities() {
  return fetchCities(client);
}

export function getCity(slug: string) {
  return fetchCity(client, slug);
}

export function getWorldConfig() {
  return fetchWorldConfig(client);
}
