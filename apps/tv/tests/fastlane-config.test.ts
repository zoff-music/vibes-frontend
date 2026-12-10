import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const tvRoot = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(tvRoot, '../..');
const fastlaneDir = path.join(tvRoot, 'fastlane');
const androidMetaDir = path.join(fastlaneDir, 'metadata/android/en-US');

describe('TV Fastlane store automation config', () => {
  it('configures Google Play TV package identity without embedded credentials', () => {
    const appfile = readFileSync(path.join(fastlaneDir, 'Appfile'), 'utf8');
    const fastfile = readFileSync(path.join(fastlaneDir, 'Fastfile'), 'utf8');

    expect(appfile).toContain('package_name("me.zoff.tv")');
    expect(appfile).toContain('ENV["GOOGLE_PLAY_JSON_KEY_FILE"]');
    expect(appfile).not.toContain('@');
    expect(fastfile).not.toContain('@');
    expect(fastfile).not.toContain('-----BEGIN PRIVATE KEY-----');
    expect(fastfile).toContain('upload_to_play_store');
  });

  it('keeps Android TV Google Play metadata within store character limits', () => {
    const title = readFileSync(
      path.join(androidMetaDir, 'title.txt'),
      'utf8',
    ).trim();
    const shortDescription = readFileSync(
      path.join(androidMetaDir, 'short_description.txt'),
      'utf8',
    ).trim();
    const fullDescription = readFileSync(
      path.join(androidMetaDir, 'full_description.txt'),
      'utf8',
    ).trim();
    const changelog = readFileSync(
      path.join(androidMetaDir, 'changelogs/default.txt'),
      'utf8',
    ).trim();

    expect(title.length).toBeGreaterThan(0);
    expect(title.length).toBeLessThanOrEqual(30);
    expect(shortDescription.length).toBeGreaterThan(0);
    expect(shortDescription.length).toBeLessThanOrEqual(80);
    expect(fullDescription.length).toBeGreaterThan(0);
    expect(fullDescription.length).toBeLessThanOrEqual(4000);
    expect(changelog.length).toBeGreaterThan(0);
    expect(changelog.length).toBeLessThanOrEqual(500);
  });

  it('points at populated Android TV screenshots and feature graphic', () => {
    const tvScreenshotsDir = path.join(
      repoRoot,
      'docs/releases/native-2026-12/store-screenshots/android-tv',
    );
    const featureGraphic = path.join(tvRoot, 'docs/google-play-feature.png');

    expect(existsSync(tvScreenshotsDir)).toBe(true);
    expect(existsSync(featureGraphic)).toBe(true);
    expect(
      readdirSync(tvScreenshotsDir).filter((f) => f.endsWith('.jpg')).length,
    ).toBeGreaterThanOrEqual(4);
  });
});
