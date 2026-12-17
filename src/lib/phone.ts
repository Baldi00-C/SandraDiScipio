/**
 * Country calling codes of the phone fields (D-124): every phone number is
 * written with its country prefix, in a menu at the side of the number.
 * The prefix is already chosen from where the visitor is; country names
 * come from the Intl data, in the language of the page.
 */

/** Countries offered in the menu (ISO 3166 code and calling code). */
export const phoneCountries = [
  { code: "IT", dial: "39" },
  { code: "ES", dial: "34" },
  { code: "VE", dial: "58" },
  { code: "CH", dial: "41" },
  { code: "SM", dial: "378" },
  { code: "VA", dial: "39" },
  { code: "MC", dial: "377" },
  { code: "FR", dial: "33" },
  { code: "DE", dial: "49" },
  { code: "AT", dial: "43" },
  { code: "BE", dial: "32" },
  { code: "NL", dial: "31" },
  { code: "LU", dial: "352" },
  { code: "PT", dial: "351" },
  { code: "GB", dial: "44" },
  { code: "IE", dial: "353" },
  { code: "PL", dial: "48" },
  { code: "RO", dial: "40" },
  { code: "GR", dial: "30" },
  { code: "SE", dial: "46" },
  { code: "NO", dial: "47" },
  { code: "DK", dial: "45" },
  { code: "US", dial: "1" },
  { code: "CA", dial: "1" },
  { code: "MX", dial: "52" },
  { code: "AR", dial: "54" },
  { code: "BR", dial: "55" },
  { code: "CL", dial: "56" },
  { code: "CO", dial: "57" },
  { code: "PE", dial: "51" },
  { code: "EC", dial: "593" },
  { code: "UY", dial: "598" },
  { code: "AE", dial: "971" },
  { code: "AU", dial: "61" },
] as const;

export type PhoneCountry = (typeof phoneCountries)[number]["code"];

/**
 * Menu options in the language of the page, sorted by country name. The
 * prefix comes first, so a narrow menu still shows it: "+39 Italia".
 */
export function phoneCountryOptions(locale: string): { value: PhoneCountry; label: string }[] {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return phoneCountries
    .map(({ code, dial }) => ({ value: code, name: names.of(code) ?? code, dial }))
    .sort((a, b) => a.name.localeCompare(b.name, locale))
    .map(({ value, name, dial }) => ({ value, label: `+${dial} ${name}` }));
}

/** Country chosen before the browser says more: the one of the page language. */
export function defaultPhoneCountry(locale: string): PhoneCountry {
  return locale === "es" ? "ES" : locale === "en" ? "GB" : "IT";
}

/** Main time zones of the countries in the menu. */
const timeZoneCountries: Record<string, PhoneCountry> = {
  "Europe/Rome": "IT",
  "Europe/Madrid": "ES",
  "Atlantic/Canary": "ES",
  "America/Caracas": "VE",
  "Europe/Zurich": "CH",
  "Europe/San_Marino": "SM",
  "Europe/Vatican": "VA",
  "Europe/Monaco": "MC",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Vienna": "AT",
  "Europe/Brussels": "BE",
  "Europe/Amsterdam": "NL",
  "Europe/Luxembourg": "LU",
  "Europe/Lisbon": "PT",
  "Europe/London": "GB",
  "Europe/Dublin": "IE",
  "Europe/Warsaw": "PL",
  "Europe/Bucharest": "RO",
  "Europe/Athens": "GR",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "America/Mexico_City": "MX",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Buenos_Aires": "AR",
  "America/Sao_Paulo": "BR",
  "America/Santiago": "CL",
  "America/Bogota": "CO",
  "America/Lima": "PE",
  "America/Guayaquil": "EC",
  "America/Montevideo": "UY",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "Asia/Dubai": "AE",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
};

const isMenuCountry = (code: string): code is PhoneCountry => phoneCountries.some((country) => country.code === code);

/**
 * Where the visitor is, from the browser: the country of the first language
 * setting that names one in the menu (es-VE → Venezuela), else the time
 * zone, else the fallback. No location is asked or sent anywhere.
 */
export function guessPhoneCountry(languages: readonly string[], timeZone: string, fallback: string): string {
  for (const language of languages) {
    const region = language.split("-")[1]?.toUpperCase() ?? "";
    if (isMenuCountry(region)) return region;
  }
  if (timeZone.startsWith("America/") && !(timeZone in timeZoneCountries)) {
    return isMenuCountry(fallback) && fallback !== "GB" ? fallback : "US";
  }
  return timeZoneCountries[timeZone] ?? fallback;
}

/** Calling code of a country of the menu, or "" when none is chosen. */
export function dialCode(country: string): string {
  return phoneCountries.find(({ code }) => code === country)?.dial ?? "";
}

/** A number is valid with a chosen prefix and at least 6 digits. */
export function isValidPhone(country: string, number: string): boolean {
  return dialCode(country) !== "" && number.replace(/\D/g, "").length >= 6;
}

/** The number with its prefix, as Sandra reads it: "+39 333 123 4567". */
export function fullPhone(country: string, number: string): string {
  const dial = dialCode(country);
  const value = number.trim();
  return dial && value ? `+${dial} ${value}` : value;
}
