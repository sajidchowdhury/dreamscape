import {
  ApiClient,
  getCities as fetchCities,
  getCity as fetchCity,
  getWorldConfig as fetchWorldConfig,
  getCityPois as fetchCityPois,
  getCityProperties as fetchCityProperties,
  getProperty as fetchProperty,
} from '@dreamscape/api-client';

// NEXT_PUBLIC_API_URL semantics:
//   set (e.g. "http://localhost:8000") → the browser calls the API directly.
//       This is the non-Docker dev default and needs CORS on the API.
//   empty string                       → same-origin mode: the browser calls
//       this Next.js server itself, and the route handler at
//       src/app/api/v1/[[...path]]/route.ts forwards the calls to the API
//       service over the internal network (Docker compose default —
//       no cross-origin requests, no CORS, works on any host/port).
const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').trim();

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
