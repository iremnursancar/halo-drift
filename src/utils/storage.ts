import { STORAGE_KEYS } from '../config';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode / storage full — ignore */
  }
}

export const Storage = {
  getBest(): number {
    const v = Number(read(STORAGE_KEYS.best));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  },
  setBest(score: number): void {
    write(STORAGE_KEYS.best, String(Math.floor(score)));
  },
  getMuted(): boolean {
    return read(STORAGE_KEYS.muted) === '1';
  },
  setMuted(muted: boolean): void {
    write(STORAGE_KEYS.muted, muted ? '1' : '0');
  },
};
