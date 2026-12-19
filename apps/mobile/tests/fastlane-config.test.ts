import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const mobileRoot = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(mobileRoot, '../..');
const fastlaneDir = path.join(mobileRoot, 'fastlane');
const androidMetaDir = path.join(fastlaneDir, 'metadata/android/en-US');

describe('mobile Fastlane store automation config', () => {
  it('configures App Store Connect and Google Play identities without embedded credentials', () => {
    const appfile = readFileSync(path.join(fastlaneDir, 'Appfile'), 'utf8');
    const fastfile = readFileSync(path.join(fastlaneDir, 'Fastfile'), 'utf8');

    expect(appfile).toContain('app_identifier("me.zoff.mobile")');
    expect(appfile).toContain('ENV["APPLE_ID"]');
    expect(appfile).toContain('package_name("me.zoff.mobile")');
    expect(appfile).toContain('ENV["GOOGLE_PLAY_JSON_KEY_FILE"]');
    expect(appfile).not.toContain('@');
    expect(fastfile).not.toContain('@');
    expect(fastfile).not.toContain('-----BEGIN PRIVATE KEY-----');
    expect(fastfile).toContain('upload_to_app_store');
    expect(fastfile).toContain('upload_to_play_store');
  });

  it('syncs room chat and the new age rating answers without overriding other declarations', () => {
    const fastfile = readFileSync(path.join(fastlaneDir, 'Fastfile'), 'utf8');
    const ratingPath = 'docs/app-store/metadata/age-rating.json';
    expect(fastfile).toContain(
      `AGE_RATING_PATH = File.join(APP_ROOT, "${ratingPath}")`,
    );
    // Deliver (iOS) accepts this option; Supply (Google Play) rejects it.
    expect(
      fastfile.split('app_rating_config_path: AGE_RATING_PATH'),
    ).toHaveLength(2);
    expect(fastfile.indexOf('app_rating_config_path')).toBeLessThan(
      fastfile.indexOf('platform :android'),
    );
    expect(
      JSON.parse(readFileSync(path.join(mobileRoot, ratingPath), 'utf8')),
    ).toEqual({
      messagingAndChat: true,
      userGeneratedContent: true,
      sharedLocation: false,
      datingAndRelationships: false,
    });
  });

  it('keeps Google Play metadata within store character limits', () => {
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

  it('points at populated iOS and Android screenshot directories', () => {
    const iosPhoneDir = path.join(
      mobileRoot,
      'docs/app-store/screenshots/iphone-6.9',
    );
    const iosPadDir = path.join(
      mobileRoot,
      'docs/app-store/screenshots/ipad-13',
    );
    const androidPhoneDir = path.join(
      repoRoot,
      'docs/releases/native-2026-12/store-screenshots/android-phone',
    );

    expect(existsSync(iosPhoneDir)).toBe(true);
    expect(existsSync(iosPadDir)).toBe(true);
    expect(existsSync(androidPhoneDir)).toBe(true);
    expect(
      readdirSync(iosPhoneDir).filter((f) => f.endsWith('.jpg')).length,
    ).toBe(6);
    expect(
      readdirSync(iosPadDir).filter((f) => f.endsWith('.jpg')).length,
    ).toBe(6);
    expect(
      readdirSync(androidPhoneDir).filter((f) => f.endsWith('.jpg')).length,
    ).toBe(6);
  });
});
