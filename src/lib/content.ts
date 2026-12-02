// Copy deck and demo data. Ambag is a fictional product; names, amounts and quotes are mock data.
// GCash and Maya appear as text only (no logos). Sentence case everywhere; address the reader as "you".
// e2e tests assert on these exact strings: change them here and in e2e/ together.

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });
const pesoCents = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2 });

/** ₱1,240 */
export const formatPeso = (n: number) => peso.format(n);
/** ₱12,480.00 */
export const formatPesoCents = (n: number) => pesoCents.format(n);

export const site = {
  name: "Ambag",
  tagline: "Group expense splitter for barkadas and org events",
  disclaimer: "Ambag is a design mockup, not a real product. GCash and Maya are trademarks of their owners.",
};

/** Brand mascot: a clay alkansya. Name = barya (coins) + barkada. Decorative art uses aria-hidden; `label` is for the rare meaningful use. */
export const mascot = {
  name: "Baryada",
  label: "Baryada, the Ambag clay alkansya mascot",
};

export const nav = [
  { label: "How it works", href: "#how-it-works" },
  { label: "For orgs", href: "#for-orgs" },
  { label: "Utang tracker", href: "#utang-tracker" },
] as const;

export const cta = { label: "Get early access", href: "#early-access" } as const;

export const hero = {
  eyebrow: "For barkadas and org events",
  title: "Split the bill, not the barkada.",
  /** Rendered with "not" in accent colour. */
  titleParts: ["Split the bill, ", "not", " the barkada."] as const,
  body: "Ambag tracks who paid, scans the resibo, and settles everyone up through GCash or Maya. No awkward chat. Just gentle reminders when someone forgets.",
  primary: cta,
  secondary: { label: "See how it works", href: "#how-it-works" },
  chips: ["GCash settle-up", "Maya settle-up", "Receipt scan"] as const,
};

/** Story stops: 0 = hero overview screen, 1..4 = chapters. The phone shows `screen` at each stop. */
export const STOPS = ["overview", "add", "scan", "settle", "utang"] as const;
export type StopId = (typeof STOPS)[number];
export type ChapterId = Exclude<StopId, "overview">;

export const storyHeading = {
  id: "how-it-works",
  title: "From resibo to settled in four steps.",
  body: "Keep scrolling. The phone stays with you and changes screen as you read each step.",
};

export const chapters: ReadonlyArray<{
  id: ChapterId;
  step: number;
  label: string;
  title: string;
  body: string;
  points: readonly string[];
}> = [
  {
    id: "add",
    step: 1,
    label: "Add expense",
    title: "Add it before the bill goes cold.",
    body: "Log who paid and how to split it: equally, by item, or by share. It works offline, so the beach with no signal is fine.",
    points: ["Equal, by item, or by share", "Multiple payers per expense", "Works offline, syncs later"],
  },
  {
    id: "scan",
    step: 2,
    label: "Scan receipt",
    title: "Snap the resibo. Skip the typing.",
    body: "Point your camera at the receipt. Ambag reads every line, so you tap to assign items instead of typing them.",
    points: ["Reads items, quantities and service charge", "About one second per receipt", "Fix any line with one tap"],
  },
  {
    id: "settle",
    step: 3,
    label: "Settle up",
    title: "Fewest transfers. One tap each.",
    body: "Ambag works out the smallest set of payments, then opens GCash or Maya with the amount filled in. Paid debts mark themselves settled.",
    points: ["Minimises the number of transfers", "Opens GCash or Maya, amount prefilled", "Auto-marks settled on payment"],
  },
  {
    id: "utang",
    step: 4,
    label: "Utang tracker",
    title: "Gentle reminders, so you're never the bad guy.",
    body: "The utang tracker shows who owes what across every group and sends polite nudges on a schedule you choose.",
    points: ["Every group in one list", "Friendly reminder templates", "You choose how often, or never"],
  },
];

/** Floating notification cards shown beside the phone, keyed by stop. */
export const callouts: Record<StopId, { title: string; detail: string; tone: "neutral" | "success" | "accent" }[]> = {
  overview: [
    { title: "Resibo scanned", detail: "8 items · ₱3,600 · 1.2 s", tone: "accent" },
    { title: "Rica paid ₱860", detail: "via GCash · just now", tone: "success" },
  ],
  add: [{ title: "Expense added", detail: "Samgyup dinner · split 4 ways", tone: "neutral" }],
  scan: [{ title: "8 items read", detail: "Service charge detected", tone: "accent" }],
  settle: [{ title: "3 transfers instead of 6", detail: "Everyone settles in one tap", tone: "success" }],
  utang: [{ title: "Reminder sent to Migs", detail: "“Hi Migs! Paalala lang sa ₱1,240 for Baguio.”", tone: "neutral" }],
};

/** Phone screen data, one object per stop. The 3D scene draws these; sections never render them. */
export const screens = {
  overview: {
    back: "Groups",
    title: "Baguio trip",
    meta: "4 members",
    totalLabel: "Total spent",
    total: 12480,
    rows: [
      { name: "Migs", note: "Owes you", amount: 1240, tone: "success" },
      { name: "Rica", note: "Settled via GCash", amount: 0, tone: "muted" },
      { name: "Andeng", note: "You owe", amount: -320, tone: "accent" },
      { name: "Jollibee run", note: "Split 4 ways · scanned", amount: 1096, tone: "neutral" },
    ],
    action: "Settle up with GCash",
  },
  add: {
    back: "Baguio trip",
    title: "New expense",
    expense: "Samgyup dinner",
    amount: 3600,
    paidBy: "You",
    splitModes: ["Equally", "By item", "By share"],
    activeSplit: 0,
    shares: [
      { name: "You", amount: 900 },
      { name: "Migs", amount: 900 },
      { name: "Rica", amount: 900 },
      { name: "Andeng", amount: 900 },
    ],
    action: "Save expense",
  },
  scan: {
    back: "New expense",
    title: "Scan receipt",
    status: "8 items read · 1.2 s",
    lines: [
      { item: "Samgyup set A", qty: 1, amount: 1899 },
      { item: "Unli rice", qty: 4, amount: 260 },
      { item: "Iced tea pitcher", qty: 2, amount: 330 },
      { item: "Kimchi fried rice", qty: 1, amount: 285 },
      { item: "Extra pork belly", qty: 1, amount: 499 },
      { item: "Service charge", qty: 1, amount: 327 },
    ],
    total: 3600,
    action: "Assign items",
  },
  settle: {
    back: "Baguio trip",
    title: "Settle up",
    note: "3 transfers settle everyone",
    transfers: [
      { from: "Migs", to: "You", amount: 1240 },
      { from: "You", to: "Andeng", amount: 320 },
      { from: "Rica", to: "Andeng", amount: 540 },
    ],
    methods: ["GCash", "Maya"],
    activeMethod: 1,
    action: "Pay ₱320 with Maya",
  },
  utang: {
    back: "Home",
    title: "Utang tracker",
    tabs: ["Owed to you", "You owe"],
    rows: [
      { name: "Migs", group: "Baguio trip", days: 5, amount: 1240 },
      { name: "Kat", group: "Org acquaintance party", days: 2, amount: 450 },
      { name: "Paolo", group: "Thesis printing", days: 9, amount: 180 },
    ],
    reminder: "“Hi Migs! Paalala lang sa ₱1,240 for Baguio.”",
    action: "Send reminder to Migs",
  },
} as const;

export const orgs = {
  id: "for-orgs",
  title: "Built for org events too.",
  body: "Running an acquaintance party or a fun run? Treasurers get the same tools, plus the paperwork.",
  features: [
    {
      id: "budgets",
      title: "Event budgets",
      summary: "Set a budget per event and see what's left as people log expenses.",
      detail: "Each event gets a budget with categories like venue, food and prizes. Expenses count against it as they're logged, and officers see a warning before a category runs over.",
      stat: "Per-category limits",
    },
    {
      id: "dues",
      title: "Collect dues",
      summary: "Send one request to every member and track who has paid.",
      detail: "Create a dues request once and Ambag sends each member their amount with a GCash or Maya link. Payments tick off automatically, and the treasurer sees one list of who is still pending.",
      stat: "One link per member",
    },
    {
      id: "export",
      title: "Treasurer export",
      summary: "Export a clean liquidation report when the event ends.",
      detail: "Download every expense, receipt photo and payment as a spreadsheet or PDF that is ready for liquidation. No more chasing screenshots in the group chat.",
      stat: "CSV and PDF",
    },
    {
      id: "roles",
      title: "Roles and approvals",
      summary: "Officers approve big expenses before they count.",
      detail: "Give members, officers and the treasurer different permissions. Expenses above a limit you set wait for an officer's approval before they count against the budget.",
      stat: "Approval limits",
    },
  ],
} as const;

export const utang = {
  id: "utang-tracker",
  title: "Your utang tracker.",
  body: "Who owes what across every group, with reminders you control. Try it: this demo runs on your device only.",
  tabs: ["Owed to you", "You owe", "Settled"] as const,
  owedToYou: [
    { id: "migs", name: "Migs", group: "Baguio trip", days: 5, amount: 1240 },
    { id: "kat", name: "Kat", group: "Org acquaintance party", days: 2, amount: 450 },
    { id: "paolo", name: "Paolo", group: "Thesis printing", days: 9, amount: 180, remindedToday: true },
  ],
  youOwe: [] as { id: string; name: string; group: string; days: number; amount: number }[],
  settled: [
    { id: "rica", name: "Rica", group: "Baguio trip", amount: 860, via: "GCash" },
    { id: "andeng", name: "Andeng", group: "Jollibee run", amount: 274, via: "Maya" },
  ],
  empty: {
    owedToYou: {
      title: "No one owes you right now.",
      body: "When you pay for the group, Ambag adds everyone's share here and can remind them for you.",
    },
    youOwe: {
      title: "Nothing you owe. Nice.",
      body: "When a friend logs an expense you're part of, it shows up here with a one-tap GCash or Maya button.",
    },
  },
  forgiveHeading: "Forgive an utang",
  forgiveSelectLabel: "Who to forgive",
  remindLabel: (name: string) => `Send reminder to ${name}`,
  remindedNote: (name: string) => `You reminded ${name} today. You can send the next reminder tomorrow.`,
  sentStatus: (name: string) => `Reminder sent to ${name}.`,
  /** Button label once a reminder went out today (button is aria-disabled, note explains when the next one is allowed). */
  sentLabel: (name: string) => `Reminder sent to ${name}`,
  forgive: {
    label: (name: string) => `Forgive ${name}'s utang`,
    confirm: (amount: string) => `Forgive ${amount}`,
    warning: (name: string, amount: string) => `This removes the ${amount} ${name} owes you. You can't undo this.`,
    cancel: "Cancel",
    done: (name: string) => `${name}'s utang was forgiven.`,
  },
};

export const earlyAccess = {
  id: "early-access",
  title: "Get early access.",
  body: "We're onboarding barkadas and student orgs first. It takes 30 seconds.",
  steps: ["About you", "Your group"] as const,
  fields: {
    name: { label: "Your name", hint: "First name is fine.", error: "Enter your name so we know who to welcome." },
    mobile: {
      label: "Mobile number",
      hint: "We'll text your invite here. 10 digits after +63, starting with 9.",
      placeholder: "917 123 4567",
      error: "Enter the 10 digits after +63, starting with 9 — for example 917 123 4567.",
      countryLabel: "Country code",
      /** Ambag launches in the Philippines first; other countries show disabled with this reason. */
      countryLocked: "Ambag is in the Philippines only for now.",
      countries: [
        { code: "PH", name: "Philippines", dial: "+63" },
        { code: "SG", name: "Singapore", dial: "+65" },
        { code: "US", name: "United States", dial: "+1" },
        { code: "AE", name: "United Arab Emirates", dial: "+971" },
      ],
    },
    groupType: { label: "Group type", options: ["Barkada", "Student org", "Office"] as const },
    groupSize: {
      label: "Group size",
      hint: "Roughly how many people split expenses together.",
      error: "Enter a group size from 2 to 500.",
    },
    wallet: { label: "Wallet you use most", options: ["GCash", "Maya", "Both"] as const },
  },
  continue: "Continue",
  back: "Back",
  submit: "Join the waitlist",
  submitting: "Joining…",
  success: {
    title: "You're on the list.",
    body: (name: string) => `Salamat, ${name}! We'll text your invite when your spot opens.`,
    again: "Add another group",
  },
};

export const footer = {
  links: [...nav, cta],
  note: site.disclaimer,
};
