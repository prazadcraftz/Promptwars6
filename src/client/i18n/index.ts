import type { LocaleCode } from '../../config/env';
import { AR_DICT } from './ar';
import { EN_DICT } from './en';
import { ES_DICT } from './es';
import { HI_DICT } from './hi';
import type { UiDictionary } from './types';

export type { UiDictionary };

const DICTS: Readonly<Record<LocaleCode, UiDictionary>> = {
  en: EN_DICT,
  hi: HI_DICT,
  es: ES_DICT,
  ar: AR_DICT,
};

export function getUiDictionary(locale: LocaleCode): UiDictionary {
  return DICTS[locale];
}
