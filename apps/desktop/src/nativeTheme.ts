import { changelogUrl } from '@vibes/shared/changelog';

// Native windows need an opaque background before the stylesheet loads.
// Read the explicit theme rules, independent of the build host's appearance.
function background(css: string, selector: ':root' | '.dark') {
  for (const block of css.split('}')) {
    const rule = block.slice(block.lastIndexOf('{') + 1);
    const target = block.slice(0, block.lastIndexOf('{')).trimEnd();
    if (target.split(/[\n{]/).at(-1)?.trim() !== selector) continue;
    const hex = /--theme-bg:\s*#([a-f\d]{6})\s*;/i.exec(rule)?.[1];
    if (!hex) continue;
    const value = Number.parseInt(hex, 16);
    return `tauri::window::Color(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, 255)`;
  }
  throw new Error(`Missing opaque --theme-bg for ${selector}`);
}

/** Build-only inputs shared with the native shell. */
export function nativeConstants(css: string) {
  return [
    `pub const LIGHT: tauri::window::Color = ${background(css, ':root')};`,
    `pub const DARK: tauri::window::Color = ${background(css, '.dark')};`,
    `pub const RELEASE_NOTES: &str = "${changelogUrl('desktop')}";`,
    '',
  ].join('\n');
}
