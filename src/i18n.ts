import { STORAGE_KEYS } from './config';

/** UI strings in every supported language. Add a language by adding a key here. */
const STRINGS = {
  tr: {
    tapToStart: 'DOKUN VE BAŞLA',
    howTo1: 'Basılı tut → dışa süzül   ·   Bırak → içe dön',
    howTo2: 'Altın küreleri topla, kırmızıya dokunma',
    best: 'EN İYİ',
    newRecord: 'YENİ REKOR!',
    hintHold: 'BASILI TUT',
    hintHoldDesc: 'dışa süzül',
    hintRelease: 'BIRAK',
    hintReleaseDesc: 'içe dön',
    combo: 'KOMBO',
    close: 'YAKIN!',
    nova: 'NOVA!',
    gameOver: 'OYUN BİTTİ',
    score: 'SKOR',
    time: 'SÜRE',
    seconds: 'sn',
    orbs: 'KÜRE',
    playAgain: 'TEKRAR OYNA',
    menu: 'MENÜ',
  },
  en: {
    tapToStart: 'TAP TO START',
    howTo1: 'Hold → drift out   ·   Release → fall in',
    howTo2: 'Collect gold orbs, avoid the red',
    best: 'BEST',
    newRecord: 'NEW RECORD!',
    hintHold: 'HOLD',
    hintHoldDesc: 'drift out',
    hintRelease: 'RELEASE',
    hintReleaseDesc: 'fall in',
    combo: 'COMBO',
    close: 'CLOSE!',
    nova: 'NOVA!',
    gameOver: 'GAME OVER',
    score: 'SCORE',
    time: 'TIME',
    seconds: 's',
    orbs: 'ORBS',
    playAgain: 'PLAY AGAIN',
    menu: 'MENU',
  },
} as const;

export type Lang = keyof typeof STRINGS;
export type StringKey = keyof (typeof STRINGS)['tr'];
export const LANGS = Object.keys(STRINGS) as Lang[];

function detect(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.lang);
    if (saved && saved in STRINGS) return saved as Lang;
  } catch {
    /* ignore */
  }
  const nav = (navigator.language || 'en').toLowerCase();
  return nav.startsWith('tr') ? 'tr' : 'en';
}

let current: Lang = detect();
document.documentElement.lang = current;

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  document.documentElement.lang = lang;
  try {
    window.localStorage.setItem(STORAGE_KEYS.lang, lang);
  } catch {
    /* ignore */
  }
}

/** Cycle to the next language and return it. */
export function nextLang(): Lang {
  const next = LANGS[(LANGS.indexOf(current) + 1) % LANGS.length];
  setLang(next);
  return next;
}

/** Translate a UI string. */
export function t(key: StringKey): string {
  return STRINGS[current][key];
}

