export const STORAGE_PREFIX = 'ka_';
export const EVENT_PREFIX = 'ka-';

export const THEME_KEY = `${STORAGE_PREFIX}theme`;
export const FONT_SIZE_KEY = `${STORAGE_PREFIX}font_size`;
export const ACADEMIC_YEAR_KEY = `${STORAGE_PREFIX}academic_year`;
export const STUDENT_TODOS_KEY_PREFIX = `${STORAGE_PREFIX}student_todos_`;

export function prefixedKey(name) {
  const clean = String(name || '');
  return clean.startsWith(STORAGE_PREFIX) ? clean : `${STORAGE_PREFIX}${clean}`;
}

export function prefixedEvent(name) {
  const clean = String(name || '');
  return clean.startsWith(EVENT_PREFIX) ? clean : `${EVENT_PREFIX}${clean}`;
}

// Legacy prefix used before app isolation. Kept solely for one-time migration.
const LEGACY_PREFIX = 's' + 'b_';

/**
 * One-time safe migration: copies any old unprefixed/legacy-prefixed keys
 * into the new `ka_` namespace if not already present, then removes the old key.
 */
export function migrateLegacyStorageKeys() {
  if (typeof window === 'undefined') return;
  try {
    const migrateStore = (store) => {
      if (!store) return;
      const toMigrate = [];
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key && key.startsWith(LEGACY_PREFIX)) {
          toMigrate.push(key);
        }
      }
      for (const oldKey of toMigrate) {
        const newKey = `${STORAGE_PREFIX}${oldKey.slice(LEGACY_PREFIX.length)}`;
        const oldVal = store.getItem(oldKey);
        if (oldVal !== null && store.getItem(newKey) === null) {
          store.setItem(newKey, oldVal);
        }
        store.removeItem(oldKey);
      }
    };

    migrateStore(window.localStorage);
    migrateStore(window.sessionStorage);
  } catch {
    // Ignore storage access errors (private mode / quota / disabled storage)
  }
}
