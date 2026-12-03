export const DEFAULT_NEXT = "/app/groups";

/** Same-origin relative path only; anything else (absolute URL, //host, /\host) falls back. Stops open redirects. */
export function safeNext(next: string | null | undefined) {
  return next && /^\/(?![/\\])/.test(next) ? next : DEFAULT_NEXT;
}
