import { PLAYS_PART_1 } from './playsPart1';
import { PLAYS_PART_2 } from './playsPart2';
import type { PlayDetailItem } from './playsLibraryTypes';

export * from './playsLibraryTypes';

export const OSTROVSKY_PLAYS_LIBRARY: PlayDetailItem[] = [
  ...PLAYS_PART_1,
  ...PLAYS_PART_2,
];
