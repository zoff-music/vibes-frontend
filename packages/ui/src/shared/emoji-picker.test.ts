import { isChangelogEmoji } from '@vibes/models';
import { describe, expect, it } from 'vitest';
import { findPickerEmoji } from './emoji-picker';

describe('release reaction picker', () => {
  it('opens with selectable emoji and includes flags, keycaps and multi-tone sequences', () => {
    const choices = findPickerEmoji('').map(({ emoji }) => emoji);
    expect(choices[0]).toBe('😀');
    expect(choices).toEqual(
      expect.arrayContaining(['🇳🇴', '1️⃣', '👩🏽‍🚀', '🫱🏽‍🫲🏿']),
    );
    expect(choices.every(isChangelogEmoji)).toBe(true);
    expect(new Set(choices).size).toBe(choices.length);
  });

  it('searches names, keywords and individual skin tones', () => {
    expect(
      findPickerEmoji(' Medium  astronaut WOMAN ').some(
        ({ emoji }) => emoji === '👩🏽‍🚀',
      ),
    ).toBe(true);
    expect(findPickerEmoji('hello').some(({ emoji }) => emoji === '👋')).toBe(
      true,
    );
    expect(findPickerEmoji('nonexistent-emoji')).toEqual([]);
  });

  it('preserves a single pasted emoji even when it uses a different qualification', () => {
    expect(findPickerEmoji('❤')).toEqual([
      expect.objectContaining({ emoji: '❤' }),
    ]);
    expect(findPickerEmoji('🥳🥳')).toEqual([]);
  });
});
