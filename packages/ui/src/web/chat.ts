import { chatNameColorIndex } from '../shared/chat';

const nameColors = [
  'text-sky-700 dark:text-sky-300',
  'text-violet-700 dark:text-violet-300',
  'text-amber-800 dark:text-amber-200',
  'text-emerald-800 dark:text-emerald-300',
  'text-pink-700 dark:text-pink-300',
];

export function chatNameColor(userId: string): string {
  return nameColors[chatNameColorIndex(userId)];
}
