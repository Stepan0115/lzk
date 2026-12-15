import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';

/** useState с сохранением в localStorage под ключом key */
export function useStoredState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const resolve = () => (typeof initial === 'function' ? (initial as () => T)() : initial);
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) return JSON.parse(raw) as T;
    } catch {
      /* повреждённое значение — берём начальное */
    }
    return resolve();
  });

  useEffect(() => {
    saveJSON(key, value);
  }, [key, value]);

  return [value, setValue];
}

/** Значение из localStorage без записи (для флагов «показано сегодня») */
export function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function writeFlag(key: string, value: boolean): void {
  try {
    if (value) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export { loadJSON };
