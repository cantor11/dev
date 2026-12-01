import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Phone numbers (the owner's and the references') live only inside the CV PDF.
 * This guard reads every tracked text file, not just the data modules, so a
 * number pasted into a README, the JSON-LD, an SVG or a test fails the suite.
 */
const TEXT_FILE = /\.(ts|tsx|js|mjs|cjs|json|md|html|xml|txt|css|svg|yml|yaml|webmanifest)$/i;
/** +57 3xx xxx xxxx and the spaced local form 3xx xxx xxxx. */
const PHONE = /(\+57[\s-]?3\d{2}[\s-]?\d{3}[\s-]?\d{4})|(\b3\d{2} \d{3} \d{4}\b)/;

function trackedTextFiles(): string[] {
  const out = execSync('git ls-files', { encoding: 'utf8', cwd: process.cwd() });
  return out
    .split('\n')
    .map((file) => file.trim())
    .filter((file) => TEXT_FILE.test(file) && file !== 'package-lock.json');
}

describe('Privacy', () => {
  it('keeps phone numbers out of every tracked text file', () => {
    const files = trackedTextFiles();
    expect(files.length).toBeGreaterThan(50);
    const offenders = files.filter((file) => PHONE.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
