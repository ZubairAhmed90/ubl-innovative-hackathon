import type { StateStorage } from 'zustand/middleware';

/**
 * Safe storage for OTA builds: if AsyncStorage native module is missing
 * or broken (APK built before the dependency / bridge mismatch), fall
 * back to in-memory so the app does not crash on launch.
 */
const memory = new Map<string, string>();

type AsyncStorageLike = {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
  removeItem: (k: string) => Promise<void>;
};

let asyncStorage: AsyncStorageLike | null = null;
let probed = false;

function probeAsyncStorage(): AsyncStorageLike | null {
  if (probed) return asyncStorage;
  probed = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage');
    const candidate = (mod?.default || mod) as AsyncStorageLike | undefined;
    if (
      candidate &&
      typeof candidate.getItem === 'function' &&
      typeof candidate.setItem === 'function' &&
      typeof candidate.removeItem === 'function'
    ) {
      asyncStorage = candidate;
    } else {
      asyncStorage = null;
    }
  } catch {
    asyncStorage = null;
  }
  return asyncStorage;
}

export const safeAppStorage: StateStorage = {
  getItem: async (name) => {
    try {
      const store = probeAsyncStorage();
      if (store) {
        const value = await store.getItem(name);
        if (value != null) {
          memory.set(name, value);
          return value;
        }
      }
    } catch {
      asyncStorage = null;
    }
    return memory.get(name) ?? null;
  },
  setItem: async (name, value) => {
    memory.set(name, value);
    try {
      const store = probeAsyncStorage();
      if (store) await store.setItem(name, value);
    } catch {
      asyncStorage = null;
    }
  },
  removeItem: async (name) => {
    memory.delete(name);
    try {
      const store = probeAsyncStorage();
      if (store) await store.removeItem(name);
    } catch {
      asyncStorage = null;
    }
  },
};
