/** Size budget guards (BUILD-PLAN §13 / ADR-003): world data <= 120 KB. */

import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const worldJsonPath = fileURLToPath(new URL('./bangladesh.json', import.meta.url));

describe('world data size budget', () => {
  it('keeps bangladesh.json under 120 KB', () => {
    const bytes = statSync(worldJsonPath).size;
    expect(bytes).toBeLessThanOrEqual(120 * 1024);
  });

  it('records Natural Earth as the licensed source of the geometry', () => {
    const data = JSON.parse(readFileSync(worldJsonPath, 'utf8')) as {
      meta: { sources: { name: string; license: string; sha256: string }[] };
    };
    const names = data.meta.sources.map((source) => source.name).join(' ');
    expect(names).toContain('Natural Earth');
    for (const source of data.meta.sources) {
      expect(source.license).toBeTruthy();
      expect(source.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});
