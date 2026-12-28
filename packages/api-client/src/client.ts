import { ApiError, NetworkError } from './errors';

export interface ApiClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor({ baseUrl, fetchImpl = fetch }: ApiClientOptions) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.fetchImpl = fetchImpl;
  }

  async getJson<T>(path: string): Promise<T> {
    let response: Response;

    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
    } catch (cause) {
      throw new NetworkError('Network request failed', { cause });
    }

    if (!response.ok) {
      throw new ApiError(`API responded with ${response.status}`, response.status);
    }

    return (await response.json()) as T;
  }
}
