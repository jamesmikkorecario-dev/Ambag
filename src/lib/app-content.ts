/** All copy for the signed-in app and sign-in. Same rules as content.ts: plain, direct, sentence case. */

export const appNav = {
  label: "App",
  groups: "Groups",
  utang: "Utang",
  profile: "Profile",
};

export const notConfigured = {
  title: "App not configured",
  body: "This deployment has no backend yet, so sign-in and groups are switched off. The landing page works as usual.",
};

export const signIn = {
  title: "Sign in to Ambag",
  lede: "Enter your email and we’ll send you a link. No password to remember.",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  emailInvalid: "Enter a valid email, like juan@example.com.",
  submit: "Email me a link",
  sending: "Sending…",
  sentTitle: "Check your email",
  sentBody: (email: string) => `We sent a sign-in link to ${email}. It works once, so open it on this device.`,
  sentRetry: "Use a different email",
  devTip: "Local dev: open the mail at http://127.0.0.1:54324.",
  error: "We couldn’t send the link. Check your connection and try again.",
  linkError: "That link is expired or was already used. Request a new one.",
};

export const groups = {
  title: "Groups",
  emptyTitle: "No groups yet",
  emptyBody: "Groups you create or join show up here.",
  kind: { barkada: "Barkada", org: "Org" },
  loadError: "Couldn’t load your groups. Refresh to try again.",
};

export const utang = {
  title: "Utang",
  emptyTitle: "Nothing owed yet",
  emptyBody: "What you owe and what friends owe you, across all groups, will show up here.",
};

export const profile = {
  title: "Profile",
  emailLabel: "Email",
  nameLabel: "Display name",
  nameHint: "Friends see this in groups.",
  nameInvalid: "Enter a name between 1 and 60 characters.",
  save: "Save name",
  saving: "Saving…",
  saved: "Saved.",
  saveError: "Couldn’t save. Try again.",
  signOut: "Sign out",
};
