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
  newGroup: "New group",
  balance: { owed: "you get back", owe: "you owe", even: "settled up" },
  form: {
    title: "New group",
    nameLabel: "Group name",
    namePlaceholder: "Baguio trip",
    nameInvalid: "Enter a name of 60 characters or fewer.",
    kindLabel: "Type",
    submit: "Create group",
    submitting: "Creating…",
    back: "Back",
    error: "Couldn’t create the group. Try again.",
  },
};

/** Group home. Amount strings come from formatCentavos. */
export const group = {
  back: "All groups",
  owed: (amount: string) => `You get back ${amount}`,
  owe: (amount: string) => `You owe ${amount}`,
  even: "All settled",
  totalSpent: (amount: string) => `${amount} spent in total`,
  addExpense: "Add expense",
  expensesTitle: "Expenses",
  expensesEmptyTitle: "No expenses yet",
  expensesEmptyBody: "Add the first one and everyone’s balance updates here.",
  paidBy: (name: string) => `Paid by ${name}`,
  paidByAndOthers: (name: string, others: number) => `Paid by ${name} and ${others} ${others === 1 ? "other" : "others"}`,
  peopleTitle: "Balances",
  manageMembers: "Members",
  you: "you",
  loadError: "Couldn’t load this group. Refresh to try again.",
};

export const members = {
  title: "Members",
  back: "Back to group",
  listLabel: "Group members",
  roles: { owner: "Owner", treasurer: "Treasurer", officer: "Officer", member: "Member" },
  guest: "Guest",
  you: "you",
  roleLabel: (name: string) => `Role for ${name}`,
  addGuestTitle: "Add a guest",
  addGuestHint: "For friends without Ambag. They can claim their spot later with an invite.",
  guestNameLabel: "Guest name",
  guestNameInvalid: "Enter a name of 60 characters or fewer.",
  addGuest: "Add guest",
  addingGuest: "Adding…",
  inviteTitle: "Invite people",
  inviteOnlyStaff: "Ask an owner, treasurer or officer for an invite link.",
  leave: "Leave group",
  leaveConfirm: "Leave this group? You’ll need a new invite to come back.",
  leaveConfirmAction: "Yes, leave",
  remove: (name: string) => `Remove ${name}`,
  removeConfirm: (name: string) => `Remove ${name} from the group? Their balance is settled, so nothing changes for the others.`,
  removeConfirmAction: "Yes, remove",
  cancel: "Cancel",
  errors: {
    generic: "That didn’t work. Try again.",
    forbidden: "You don’t have permission to do that.",
    last_owner: "A group needs at least one owner. Make someone else an owner first.",
    balance_not_settled: "Settle up first. This person still owes or is owed money in the group.",
    member_has_history: "This person is on past expenses, so they can’t be removed.",
  },
};

export const invite = {
  create: "Create invite link",
  creating: "Creating…",
  claim: "Invite to claim",
  linkLabel: "Invite link",
  copy: "Copy link",
  copied: "Link copied.",
  copyFailed: "Couldn’t copy. Select the link and copy it by hand.",
  qrAlt: "QR code for the invite link",
  expires: (date: string) => `Anyone with this link can join until ${date}.`,
  expiresClaim: (date: string) => `Opens this guest’s spot for whoever uses it, until ${date}.`,
  error: "Couldn’t create the invite. Try again.",
};

export const join = {
  title: "Join this group?",
  body: "You were invited to share expenses in a group. You’ll see its balances and expenses once you join.",
  submit: "Join group",
  joining: "Joining…",
  back: "Not now",
  expired: "This invite link has expired or was already used. Ask for a new one.",
  error: "Couldn’t join the group. Try again.",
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
