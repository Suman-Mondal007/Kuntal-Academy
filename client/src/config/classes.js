export const MIN_CLASS = 3;
export const MAX_CLASS = 10;
export const CLASSES = Array.from(
  { length: MAX_CLASS - MIN_CLASS + 1 },
  (_, i) => MIN_CLASS + i
);
export const CLASS_STRING_VALUES = CLASSES.map(String);
export const CLASS_FILTER_VALUES = ['all', ...CLASS_STRING_VALUES];
export const CLASS_OPTIONS = CLASSES.map((cls) => ({
  value: String(cls),
  label: `Class ${cls}`,
}));
export const CLASS_NUMBER_OPTIONS = CLASSES.map((cls) => ({
  value: cls,
  label: `Class ${cls}`,
}));
export const CLASS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Classes' },
  ...CLASS_OPTIONS,
];

export const SUBJECTS = ['English Literature', 'English Grammar'];
export const DEFAULT_SUBJECT = SUBJECTS[0];
