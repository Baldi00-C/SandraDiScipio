/**
 * Email address check shared by the browser and the server. Printable ASCII
 * without the characters that would add a second recipient or a display name.
 */
const emailPattern = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && /^[\x21-\x7e]+$/.test(email) && emailPattern.test(email);
}
