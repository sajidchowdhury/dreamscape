import {
  ApiClient,
  getCities as fetchCities,
  getCity as fetchCity,
  getWorldConfig as fetchWorldConfig,
  getCityPois as fetchCityPois,
  getCityProperties as fetchCityProperties,
  getProperty as fetchProperty,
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

export function getCityPois(slug: string) {
  return fetchCityPois(client, slug);
}

export function getCityProperties(slug: string) {
  return fetchCityProperties(client, slug);
}

export function getProperty(id: number) {
  return fetchProperty(client, id);
}
