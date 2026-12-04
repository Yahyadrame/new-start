import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './audio-manifest.json';

describe('liste des voix préparées', () => {
  it('chaque entrée a son fichier dans public/', () => {
    const missing = Object.values(manifest as Record<string, string>).filter(
      (file) => !existsSync(join(process.cwd(), 'public', file)),
    );
    expect(missing).toEqual([]);
  });
});
