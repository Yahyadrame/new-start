import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Chaque contrôleur sous « admin » doit porter la garde : un oubli ouvrirait la console. */
describe('les routes admin', () => {
  const src = new URL('../src/', import.meta.url);
  const controllers = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.controller.ts'))
    .flatMap((file) =>
      readFileSync(new URL(file, src), 'utf8')
        .split(/(?=@Controller\()/)
        .filter((part) => part.startsWith("@Controller('admin"))
        .map((part) => [file, part] as const),
    );

  it('existent', () => expect(controllers.length).toBeGreaterThan(2));

  it.each(controllers)('%s est réservé à l’équipe', (_, source) => {
    expect(source).toMatch(/^@Controller\('[^']+'\)\n@UseGuards\(AccessGuard, AdminGuard/);
  });
});
