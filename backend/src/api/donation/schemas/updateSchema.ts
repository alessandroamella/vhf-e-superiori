import type { Schema } from "express-validator";

/** Accepts a bare username or a full paypal.me / paypal.com/paypalme link */
export function parsePaypalMeUser(raw: string): string | null {
  const s = raw.trim();
  if (s === "") return "";
  const m = s.match(
    /^(?:https?:\/\/)?(?:www\.)?(?:paypal\.me|paypal\.com\/paypalme)\/([A-Za-z0-9._-]+)\/?(?:[?#].*)?$/i,
  );
  const user = m ? m[1] : s;
  return /^[A-Za-z0-9._-]{1,100}$/.test(user) ? user : null;
}

/** IBAN checksum validation (ISO 13616, mod 97) */
export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const digits = /\d/.test(ch) ? ch : (ch.charCodeAt(0) - 55).toString();
    for (const d of digits) {
      remainder = (remainder * 10 + Number(d)) % 97;
    }
  }
  return remainder === 1;
}

const optionalString = (max: number, msg: string): Schema[string] => ({
  optional: true,
  isString: { errorMessage: msg },
  trim: true,
  isLength: { options: { max }, errorMessage: msg },
});

const updateSchema: Schema = {
  description: optionalString(3000, "Descrizione non valida (max 3000)"),
  paypalEnabled: { optional: true, isBoolean: true, toBoolean: true },
  paypalMeUser: {
    optional: true,
    isString: true,
    custom: {
      options: (v: string) => parsePaypalMeUser(v) !== null,
      errorMessage: "Link o utente PayPal.me non valido",
    },
    customSanitizer: { options: (v: string) => parsePaypalMeUser(v) },
  },
  suggestedAmounts: {
    optional: true,
    isArray: {
      options: { max: 8 },
      errorMessage: "Massimo 8 importi suggeriti",
    },
  },
  "suggestedAmounts.*": {
    isFloat: {
      options: { min: 1, max: 10000 },
      errorMessage: "Importo suggerito non valido",
    },
    toFloat: true,
  },
  bankEnabled: { optional: true, isBoolean: true, toBoolean: true },
  iban: {
    optional: true,
    isString: true,
    customSanitizer: {
      options: (v: string) => v.replace(/\s+/g, "").toUpperCase(),
    },
    custom: {
      options: (v: string) => v === "" || isValidIban(v),
      errorMessage: "IBAN non valido",
    },
  },
  bankHolder: optionalString(100, "Intestatario non valido (max 100)"),
  bankName: optionalString(100, "Nome banca non valido (max 100)"),
  transferReason: optionalString(140, "Causale non valida (max 140)"),
  supporters: {
    optional: true,
    isArray: {
      options: { max: 500 },
      errorMessage: "Troppi sostenitori (max 500)",
    },
  },
  "supporters.*.name": {
    isString: true,
    trim: true,
    isLength: {
      options: { min: 1, max: 100 },
      errorMessage: "Nome sostenitore non valido",
    },
  },
  "supporters.*.note": optionalString(200, "Nota sostenitore non valida"),
};

export default updateSchema;
