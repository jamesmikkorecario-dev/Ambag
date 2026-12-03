import type { ExpenseInput } from "@/lib/expense/build";

/** One expense save waiting for a connection. `id` is the expense id, so queuing an edit again replaces the older copy. */
export type QueuedExpense = {
  id: string;
  groupId: string;
  input: ExpenseInput;
  queuedAt: number;
  attempts: number;
  /** Set when the server rejected it: it stays queued but is not retried until the user taps Sync now. */
  lastError?: string;
};

export type OutboxStore = {
  all(): Promise<QueuedExpense[]>;
  get(id: string): Promise<QueuedExpense | undefined>;
  put(item: QueuedExpense): Promise<void>;
  delete(id: string): Promise<void>;
};

export type SendResult = { ok: true } | { ok: false; error: string };
export type SyncResult = { sent: number; rejected: number; offline: boolean };

/** Fires on `window` whenever the outbox changes; `detail` is "queued" right after an expense was queued. */
export const OUTBOX_EVENT = "ambag-outbox";
/** sessionStorage timestamp so the "saved on this phone" notice survives the hard navigation an offline route change falls back to. */
export const NOTICE_KEY = "ambag-outbox-notice";

function notify(kind: "queued" | "changed") {
  if (typeof window === "undefined") return;
  if (kind === "queued") sessionStorage.setItem(NOTICE_KEY, String(Date.now()));
  window.dispatchEvent(new CustomEvent(OUTBOX_EVENT, { detail: kind }));
}

const DB = "ambag-outbox";
const STORE = "expenses";
let opened: Promise<IDBDatabase> | undefined;

function open() {
  return (opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opened = undefined;
      reject(req.error);
    };
  }));
}

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>) {
  const tx = (await open()).transaction(STORE, mode);
  const req = op(tx.objectStore(STORE));
  return new Promise<T>((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const idbStore: OutboxStore = {
  all: () => run("readonly", (s) => s.getAll()),
  get: (id) => run("readonly", (s) => s.get(id)),
  put: (item) => run("readwrite", (s) => s.put(item)).then(() => {}),
  delete: (id) => run("readwrite", (s) => s.delete(id)).then(() => {}),
};

export async function listQueued(store: OutboxStore = idbStore) {
  return (await store.all()).sort((a, b) => a.queuedAt - b.queuedAt);
}

/** Saves (or replaces) the queued copy of this expense. Throws when storage is unavailable, so the caller can say so. */
export async function queueExpense(input: ExpenseInput & { id: string }, store: OutboxStore = idbStore) {
  await store.put({ id: input.id, groupId: input.groupId, input, queuedAt: Date.now(), attempts: 0 });
  notify("queued");
}

export async function remove(id: string, store: OutboxStore = idbStore) {
  await store.delete(id);
  notify("changed");
}

/** Writes `patch` unless the user re-queued the same expense while it was being sent. */
async function updateIfCurrent(store: OutboxStore, item: QueuedExpense, patch: Partial<QueuedExpense> | null) {
  const current = await store.get(item.id);
  if (current?.queuedAt !== item.queuedAt) return;
  await (patch ? store.put({ ...current, ...patch }) : store.delete(item.id));
}

let inflight: Promise<SyncResult> | undefined;

/**
 * Sends queued expenses oldest first, one at a time. `send` is the same idempotent save the form uses.
 * - `{ ok: true }`: removed.
 * - `{ ok: false }` (the server refused it): kept with `lastError`, skipped from then on unless `retryRejected`.
 * - throws (no connection): stops here and leaves the rest for the next trigger.
 * Calls overlap safely: a second call while one runs gets the running one's result.
 */
export function syncOutbox(send: (input: ExpenseInput) => Promise<SendResult>, { retryRejected = false, store = idbStore }: { retryRejected?: boolean; store?: OutboxStore } = {}) {
  return (inflight ??= (async () => {
    const result: SyncResult = { sent: 0, rejected: 0, offline: false };
    for (const item of (await listQueued(store)).filter((q) => retryRejected || !q.lastError)) {
      let r: SendResult;
      try {
        r = await send(item.input);
      } catch {
        await updateIfCurrent(store, item, { attempts: item.attempts + 1 });
        result.offline = true;
        break;
      }
      if (r.ok) {
        await updateIfCurrent(store, item, null);
        result.sent++;
      } else {
        await updateIfCurrent(store, item, { attempts: item.attempts + 1, lastError: r.error });
        result.rejected++;
      }
    }
    notify("changed");
    return result;
  })().finally(() => {
    inflight = undefined;
  }));
}
