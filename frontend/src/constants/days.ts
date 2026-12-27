export const DAY_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

// The week starts on Sunday
export const DAY_ORDER = [7, 1, 2, 3, 4, 5, 6];

// Friday and Saturday only appear if they have lessons
export const CORE_DAYS = [7, 1, 2, 3, 4];