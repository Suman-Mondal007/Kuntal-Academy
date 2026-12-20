export const MIN_CLASS = 1;
export const MAX_CLASS = 12;
export const CLASSES = Array.from({ length: MAX_CLASS }, (_, i) => i + 1);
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
