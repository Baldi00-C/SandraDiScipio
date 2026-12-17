/**
 * Country calling codes of the phone fields (D-124): every phone number is
 * written with its country prefix, chosen from a menu at the side of the
 * number. Country names come from the browser-independent Intl data, in
 * the language of the page.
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

/** Menu options in the language of the page, sorted by country name. */
export function phoneCountryOptions(locale: string): { value: PhoneCountry; label: string }[] {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return phoneCountries
    .map(({ code, dial }) => ({ value: code, name: names.of(code) ?? code, dial }))
    .sort((a, b) => a.name.localeCompare(b.name, locale))
    .map(({ value, name, dial }) => ({ value, label: `${name} +${dial}` }));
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
