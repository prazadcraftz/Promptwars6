import type { LocaleCode } from '../config/env';

export type ThemeMode = 'light' | 'dark';

export interface A11ySettings {
  readonly theme: ThemeMode;
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
  readonly plainText: boolean;
}

const SPEECH_LANG: Readonly<Record<LocaleCode, string>> = {
  en: 'en-US',
  hi: 'hi-IN',
  es: 'es-ES',
  ar: 'ar-SA',
};

export function applyDocumentLocale(doc: Document, locale: LocaleCode): void {
  doc.documentElement.lang = locale;
  doc.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
}

export function applyA11ySettings(doc: Document, settings: A11ySettings): void {
  const root = doc.documentElement;
  root.setAttribute('data-theme', settings.theme);
  root.setAttribute('data-contrast', settings.highContrast ? 'high' : 'standard');
  root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
  root.setAttribute('data-plain-text', settings.plainText ? 'true' : 'false');
}

export function speakSummary(win: Window, text: string, locale: LocaleCode): boolean {
  if (!('speechSynthesis' in win) || typeof SpeechSynthesisUtterance === 'undefined') {
    return false;
  }
  win.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG[locale];
  utterance.rate = 0.96;
  win.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeech(win: Window): void {
  if ('speechSynthesis' in win) {
    win.speechSynthesis.cancel();
  }
}

export function downloadIcsFile(doc: Document, icsContent: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = 'vayulens-window.ics';
  a.click();
  URL.revokeObjectURL(url);
}
