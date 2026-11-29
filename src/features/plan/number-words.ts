const NUMBER_WORD_VALUES: Readonly<Record<string, number>> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, half: 0.5, double: 2, triple: 3,
  cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100, mil: 1000, mitad: 0.5, doble: 2,
  शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, दस: 10, बीस: 20, पचास: 50, सौ: 100, हजार: 1000, आधा: 0.5, दोगुना: 2,
  صفر: 0, واحد: 1, اثنان: 2, ثلاثة: 3, خمسة: 5, عشرة: 10, عشرون: 20, خمسون: 50, مائة: 100, ألف: 1000, نصف: 0.5, ضعف: 2,
};

const WORD_TOKEN_RE = /[\p{L}\p{M}]+/gu;

export function normalizeLocalizedDigits(text: string): string {
  const nfkc = text.normalize('NFKC');
  let out = '';
  for (const ch of nfkc) {
    const code = ch.charCodeAt(0);
    if (code >= 0x0966 && code <= 0x096f) {
      out += String(code - 0x0966);
    } else if (code >= 0x0660 && code <= 0x0669) {
      out += String(code - 0x0660);
    } else {
      out += ch;
    }
  }
  return out;
}

export function extractNumberWords(normalizedLowerText: string): Array<{ token: string; numericValue: string }> {
  const hits: Array<{ token: string; numericValue: string }> = [];
  for (const match of normalizedLowerText.matchAll(WORD_TOKEN_RE)) {
    const w = match[0];
    const val = Object.hasOwn(NUMBER_WORD_VALUES, w) ? NUMBER_WORD_VALUES[w] : undefined;
    if (val !== undefined) {
      hits.push({ token: w, numericValue: String(val) });
    }
  }
  return hits;
}
