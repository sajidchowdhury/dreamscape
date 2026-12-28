/** Size budget guard for the city scene data (feni.json, meta.budgetNote). */

import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const feniJsonPath = fileURLToPath(new URL('../../../data/world/feni.json', import.meta.url));

describe('feni city data size budget', () => {
  it('keeps feni.json within the 1 MB raw budget', () => {
    const bytes = statSync(feniJsonPath).size;
    expect(bytes).toBeLessThanOrEqual(1024 * 1024);
  });
});
