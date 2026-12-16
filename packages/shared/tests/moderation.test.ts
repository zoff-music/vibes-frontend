import type { RoomMember, RoomRestriction } from '@vibes/models';
import { expect, test } from 'vitest';
import { canModerateListener } from '../src/hooks/useRestriction';

const listener: RoomMember = {
  userId: 'listener',
  name: 'Listener',
  isHost: false,
  isAdmin: false,
  isModerator: false,
};

const ban: RoomRestriction = {
  userId: listener.userId,
  name: listener.name,
  action: 'ban',
  expiresAt: 0,
  redactedAt: 1,
  bannedAt: 1,
};

test('only room listeners or existing restrictions are eligible targets', () => {
  expect(canModerateListener(listener, undefined)).toBe(true);
  expect(canModerateListener(undefined, undefined)).toBe(false);
  expect(canModerateListener(undefined, ban)).toBe(true);
});

test('admins and moderators may be unbanned but cannot be banned or timed out', () => {
  for (const member of [
    { ...listener, isAdmin: true },
    { ...listener, isModerator: true },
  ]) {
    expect(canModerateListener(member, undefined)).toBe(false);
    expect(canModerateListener(member, ban)).toBe(true);
  }
});
