/** PH mobile number ("09171234567", "+63 917 123 4567", "0917-123-4567") → "09171234567", or null if it isn't one. */
export function normalizePhPhone(input: string): string | null {
  const s = input.replace(/[\s\-().]/g, "");
  const m = /^(?:0|\+63)(9\d{9})$/.exec(s);
  return m ? `0${m[1]}` : null;
}
