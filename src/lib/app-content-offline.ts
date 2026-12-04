/** Copy for offline mode: banner, sync status, the "waiting to sync" rows and the offline fallback page. */
export const offline = {
  banner: "You’re offline. New expenses are saved on this device.",
  needsConnection: "Settling up and invites need a connection.",
  actionOffline: "You’re offline. This needs a connection; try again when you’re back online.",
  actionFailed: "Couldn’t reach Ambag. Check your connection and try again.",
  queued: "Saved on this device. It will sync when you’re back online.",
  pending: (n: number) => `${n} to sync`,
  syncNow: "Sync now",
  syncing: "Syncing…",
  waitingTitle: "Waiting to sync",
  waiting: "Waiting to sync",
  failed: (reason: string) => `Not synced: ${reason}`,
  discard: "Discard",
  discardLabel: (title: string) => `Discard ${title}`,
  page: {
    title: "You’re offline",
    body: "This page isn’t saved on this device yet. Open it once with a connection and it will be here next time.",
    groups: "Go to groups",
  },
};
