/** All copy for the signed-in app and sign-in. Same rules as content.ts: plain, direct, sentence case. */

export const appNav = {
  label: "App",
  groups: "Groups",
  utang: "Utang",
  profile: "Profile",
  loading: "Loading…",
};

export const notConfigured = {
  title: "App not configured",
  body: "Sign-in and groups are off because this deployment has no backend.",
};

export const notFound = {
  title: "We couldn’t find that page",
  body: "The link may be old, or the group isn’t one you’re in.",
  home: "Go to Ambag",
  app: "Open your groups",
};

export const signIn = {
  title: "Sign in to Ambag",
  lede: "New here? Continue with Google.",
  passwordNote: "Have a password? Sign in below.",
  linkLede: "We’ll email you a sign-in link.",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  emailInvalid: "Enter a valid email, like juan@example.com.",
  passwordLabel: "Password",
  passwordInvalid: "Use at least 8 characters.",
  signInSubmit: "Sign in",
  signingIn: "Signing in…",
  google: "Continue with Google",
  or: "or",
  useLink: "Email me a sign-in link instead",
  usePassword: "Use a password instead",
  wrongPassword: "That email and password don’t match. Check both and try again.",
  submit: "Email me a link",
  sending: "Sending…",
  sentTitle: "Check your email",
  sentBody: (email: string) => `We sent a sign-in link to ${email}. It works once, so open it on this device.`,
  sentRetry: "Use a different email",
  devTip: "Local dev: open the mail at http://127.0.0.1:54324.",
  error: "Something went wrong. Check your connection and try again.",
  linkError: "That link is expired or was already used. Request a new one.",
};

export const groups = {
  title: "Groups",
  emptyTitle: "No groups yet",
  emptyBody: "Create one, or open an invite link to join.",
  emptyAction: "Create your first group",
  kind: { barkada: "Barkada", org: "Org" },
  loadError: "Couldn’t load your groups. Refresh to try again.",
  newGroup: "New group",
  greeting: (name: string) => `Kumusta, ${name}`,
  balance: { owed: "you get back", owe: "you owe", even: "settled up", owedTotal: "You get back", oweTotal: "You owe" },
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

/** Search field on the groups list. */
export const groupSearch = {
  label: "Search groups",
  placeholder: "Search groups",
  clear: "Clear search",
  count: (n: number) => `${n} ${n === 1 ? "group" : "groups"}`,
  none: (q: string) => `No groups match “${q}”.`,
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
  paidBy: (name: string) => `Paid by ${name}`,
  paidByAndOthers: (name: string, others: number) => `Paid by ${name} and ${others} ${others === 1 ? "other" : "others"}`,
  peopleTitle: "Balances",
  memberCount: (n: number) => `${n} ${n === 1 ? "member" : "members"}`,
  manageMembers: "Members",
  inviteTitle: "Invite your barkada",
  inviteBody: "Share an invite link so friends can join.",
  inviteAction: "Invite people",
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
  addGuestHint: "For friends without Ambag. They can claim the spot later.",
  guestNameLabel: "Guest name",
  guestNameInvalid: "Enter a name of 60 characters or fewer.",
  addGuest: "Add guest",
  addingGuest: "Adding…",
  inviteTitle: "Invite people",
  inviteOnlyStaff: "Ask an owner, treasurer or officer for an invite link.",
  leave: "Leave",
  leaveLabel: "Leave group",
  leaveBlockedOwe: (amount: string) => `You still owe ${amount}. Settle up before you leave.`,
  leaveBlockedOwed: (amount: string) => `You are still owed ${amount}. Settle up before you leave.`,
  leaveBlockedLink: "Settle up",
  leaveConfirm: "Leave this group? You’ll need a new invite to come back.",
  leaveConfirmAction: "Yes, leave",
  remove: "Remove",
  removeLabel: (name: string) => `Remove ${name}`,
  removeConfirm: (name: string) => `Remove ${name} from the group? Their balance is settled.`,
  removeConfirmAction: "Yes, remove",
  cancel: "Cancel",
  errors: {
    generic: "That didn’t work. Try again.",
    forbidden: "You don’t have permission to do that.",
    last_owner: "A group needs at least one owner. Make someone else an owner first.",
    balance_not_settled: "Settle up first. Your balance in this group has to be ₱0.00 before you leave or are removed.",
    member_has_history: "This person is on past expenses, so they can’t be removed.",
  },
};

export const deleteGroup = {
  title: "Delete group",
  body: "Deletes the group, its expenses, payments and receipts for everyone. This can’t be undone.",
  confirm: (name: string) => `Delete ${name} for everyone? Everyone’s balance must be settled first.`,
  confirmAction: "Delete group",
  errors: {
    forbidden: "Only an owner can delete the group.",
    balance_not_settled: "Settle all balances first. Everyone in the group must be at ₱0.00.",
    payment_pending: "A payment is waiting to be confirmed. Confirm or reject it first.",
    generic: "Couldn’t delete the group. Try again.",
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
  submit: "Join group",
  joining: "Joining…",
  back: "Not now",
  expired: "This invite link has expired or was already used. Ask for a new one.",
  error: "Couldn’t join the group. Try again.",
};

export const utang = {
  title: "Utang",
  loadError: "Couldn’t load your utang. Refresh to try again.",
  friendsOweYou: "Friends owe you",
  youOweTotal: "You owe",
  tabsLabel: "Utang",
  tabs: ["Owed to you", "You owe"],
  owedEmptyTitle: "Nobody owes you right now",
  oweEmptyTitle: "You’re all paid up",
  owesYou: "owes you",
  youOwe: "you owe",
  pending: "Payment pending",
  pay: "Pay",
  payLabel: (name: string, amount: string) => `Pay ${name} ${amount}`,
  remind: "Remind",
  remindLabel: (name: string) => `Remind ${name}`,
  shared: "Reminder shared.",
  copied: "Message copied. Paste it in Messenger, Viber or SMS.",
  copyFailed: "Couldn’t copy the message. Try again.",
  schedule: "Schedule",
  scheduleLabel: (name: string) => `Schedule reminders for ${name}`,
  guestNote: "Guests can’t get scheduled reminders. Use Remind.",
};

export const reminder = {
  everyLabel: "How often",
  every: { "1": "day", "3": "3 days", "7": "week" } as Record<string, string>,
  start: "Start reminders",
  save: "Save",
  saving: "Saving…",
  summary: (every: string, next: string) => `Reminding every ${every} · next on ${next}`,
  paused: "Reminders paused",
  pause: "Pause",
  resume: "Resume",
  stop: "Stop reminders",
  stopPrompt: (name: string, amount: string) => `Stop reminding ${name} about ${amount}?`,
  stopConfirm: "Yes, stop",
  pushNote: "They get a push if they turned on reminders in their profile.",
  error: "Couldn’t update the reminder. Try again.",
};

export const profile = {
  title: "Profile",
  nameLabel: "Display name",
  nameInvalid: "Enter a name between 1 and 60 characters.",
  save: "Save name",
  saving: "Saving…",
  saved: "Saved.",
  saveError: "Couldn’t save. Try again.",
  signOut: "Sign out",
  aboutLabel: "About Ambag",
  aboutLinks: [
    { label: "About Ambag", href: "/" },
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
  signOutUnsynced: (n: number) => `You have ${n} unsynced ${n === 1 ? "expense" : "expenses"} on this device. Signing out deletes ${n === 1 ? "it" : "them"}.`,
  signOutAnyway: "Sign out anyway",
  cancel: "Cancel",
  accountTitle: "Account",
  payment: {
    title: "Payment details",
    lede: "Friends see these when they pay you.",
    gcashLabel: "GCash number",
    mayaLabel: "Maya number",
    hint: "Optional",
    invalid: "Enter the 10 digits after +63, starting with 9, like 917 123 4567.",
    save: "Save details",
    saving: "Saving…",
    saved: "Saved.",
    error: "Couldn’t save. Try again.",
  },
  qr: {
    title: "QR Ph code",
    lede: "Upload a screenshot of your GCash or Maya QR. It’s read on your phone, and only the payment code is kept.",
    alt: "Your QR Ph code",
    accountName: (name: string) => `Account name: ${name}`,
    upload: "Upload QR",
    replace: "Replace QR",
    uploading: "Checking…",
    remove: "Remove QR",
    removing: "Removing…",
    uploaded: "QR saved.",
    removed: "QR removed.",
    notFound: "We couldn’t find a QR code in that picture. Upload a screenshot of your GCash or Maya QR.",
    notQrPh: "That QR isn’t a GCash or Maya payment QR (QR Ph).",
    unreadable: "That file isn’t a picture we can read. Use a JPEG, PNG or WebP.",
    tooBig: "That picture is over 20 MB. Choose a smaller one.",
    error: "Couldn’t update the QR. Try again.",
  },
};

export const push = {
  title: "Reminders on this device",
  lede: "Get a push when a friend schedules a reminder.",
  on: "Turn on reminders",
  off: "Turn off reminders",
  working: "Working…",
  isOn: "Reminders are on.",
  isOff: "Reminders are off.",
  unsupported: "This browser can’t show reminders. Try Chrome, Edge, Firefox or Safari 16.4 or later.",
  ios: "On iPhone, add Ambag to your Home Screen first (iOS 16.4+).",
  denied: "Notifications are blocked for Ambag. Allow them in your browser’s site settings, then try again.",
  notConfigured: "Reminders on this device aren’t set up on this server yet.",
  error: "Couldn’t change reminders. Try again.",
};

export const setup = {
  title: "Get set up",
  progress: (done: number, total: number) => `${done} of ${total} done`,
  hide: "Hide",
  allSet: "You’re all set",
  items: {
    pay: "Add your GCash or Maya details",
    invite: "Invite friends to a group",
    expense: "Add your first expense",
    install: "Add Ambag to your Home Screen",
  },
  settled: { title: "All settled" },
};

export const install = {
  title: "Install Ambag",
  lede: "Open it full screen from your home screen.",
  action: "Install Ambag",
  iosTitle: "Add Ambag to your Home Screen",
  iosLede: "On iPhone, reminders only work once Ambag is on your Home Screen.",
  iosSteps: ["Tap Share in Safari’s toolbar. On newer iPhones, tap ••• first, then Share.", "Scroll down the list and tap Add to Home Screen."],
  iosMissing: "Don’t see Add to Home Screen? Scroll to the bottom of the Share list, tap Edit Actions, then tap + next to Add to Home Screen.",
  iosOther: "Open Ambag in Safari to add it to your Home Screen.",
  how: "How?",
  dismiss: "Dismiss",
};
