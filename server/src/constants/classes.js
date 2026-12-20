export const MIN_CLASS = 1;
export const MAX_CLASS = 12;
export const CLASSES = Array.from({ length: MAX_CLASS }, (_, i) => i + 1);
export const CLASS_KEYS = CLASSES.map(String);
export const isValidClass = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num >= MIN_CLASS && num <= MAX_CLASS;
};
