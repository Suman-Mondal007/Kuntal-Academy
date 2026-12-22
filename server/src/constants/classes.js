export const MIN_CLASS = 3;
export const MAX_CLASS = 10;
export const CLASSES = Array.from(
  { length: MAX_CLASS - MIN_CLASS + 1 },
  (_, i) => MIN_CLASS + i
);
export const CLASS_KEYS = CLASSES.map(String);
export const isValidClass = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num >= MIN_CLASS && num <= MAX_CLASS;
};

export const SUBJECTS = ['English Literature', 'English Grammar'];
