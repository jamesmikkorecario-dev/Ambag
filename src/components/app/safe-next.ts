export const DEFAULT_NEXT = "/app/groups";

/**
 * Same-origin relative path only; anything else (absolute URL, //host, /\host) falls back. Stops open redirects.
 * Whitespace, control characters and backslashes are rejected: URL parsers drop tab/CR/LF, so "/\t/evil.example" would become "//evil.example".
 */
export function safeNext(next: string | null | undefined) {
  return next && /^\/(?![/\\])[^\s\\\p{Cc}]*$/u.test(next) ? next : DEFAULT_NEXT;
}
