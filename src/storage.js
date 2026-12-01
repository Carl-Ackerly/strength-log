import { storageKey, SCHEMA_VERSION } from './data.js';
export function writeStoredData(storage, next, { restoring = false } = {}) {
  const old = storage.getItem(storageKey);
  if (!restoring && old) {
    const version = JSON.parse(old).version;
    if (version < SCHEMA_VERSION && !storage.getItem(storageKey + ':before-v3')) storage.setItem(storageKey + ':before-v3', old);
    if (version === 1 && !storage.getItem(storageKey + ':before-v2')) storage.setItem(storageKey + ':before-v2', old);
  }
  storage.setItem(storageKey, JSON.stringify(next));
}
