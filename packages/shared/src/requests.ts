import type { PublicRoomV3, RoomType } from '@vibes/models';

export interface RequestArgs {
  params: Readonly<Record<string, string>>;
  signal: AbortSignal;
}

export interface MutationArgs<Input> extends RequestArgs {
  input: Input;
}

export interface RequestResult<T> {
  data: T | null;
  error: string;
}

export interface RoomPageRequest {
  from: number;
  roomType: RoomType | 'ALL';
  query?: string;
  saved?: readonly Pick<PublicRoomV3, 'id' | 'name' | 'roomType'>[];
}

export type RoomPageEntry = Pick<PublicRoomV3, 'id' | 'name' | 'roomType'> &
  Partial<PublicRoomV3>;

export interface RoomPageResult {
  rooms: RoomPageEntry[];
  total: number;
  error: string;
}
