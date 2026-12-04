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
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
] as const;

export const cta = { label: "Get early access", href: "#early-access" } as const;

export const hero = {
  title: "Split the bill, not the barkada.",
  /** Rendered with "not" in accent colour. */
  titleParts: ["Split the bill, ", "not", " the barkada."] as const,
  body: "Track who paid, scan the resibo, and settle up with GCash or Maya. No awkward chats.",
  primary: cta,
  secondary: { label: "See how it works", href: "#how-it-works" },
  chipsLabel: "Built in",
  chips: ["GCash settle-up", "Maya settle-up", "Receipt scan"] as const,
  /** Mobile (below sm) labels for the same chips, so all three fit on one row. */
  chipsShort: ["GCash", "Maya", "Receipt scan"] as const,
};

/** Story stops: 0 = hero overview screen, 1..4 = chapters. The phone shows `screen` at each stop. */
export const STOPS = ["overview", "add", "scan", "settle", "utang"] as const;
export type StopId = (typeof STOPS)[number];
export type ChapterId = Exclude<StopId, "overview">;

export const storyHeading = {
  id: "how-it-works",
  title: "How Ambag works.",
  body: "Add the expense, scan the receipt, settle up, and see who still owes.",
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
    title: "Add an expense",
    body: "Log who paid and split it your way, even offline.",
    points: ["Equal, by item, or by share", "Multiple payers", "Works offline"],
  },
  {
    id: "scan",
    step: 2,
    label: "Scan receipt",
    title: "Scan the receipt",
    body: "Ambag reads every line. You just tap to assign.",
    points: ["Items, quantities, service charge", "About one second", "Fix any line in one tap"],
  },
  {
    id: "settle",
    step: 3,
    label: "Settle up",
    title: "Settle up with GCash or Maya",
    body: "Ambag finds the fewest payments and opens GCash or Maya with the amount ready.",
    points: ["Fewer transfers", "Amount prefilled", "Auto-marked as settled"],
  },
  {
    id: "utang",
    step: 4,
    label: "Utang tracker",
    title: "Track who still owes",
    body: "See who owes what in every group. Ambag nudges them for you.",
    points: ["Every group, one list", "Friendly reminders", "You set how often"],
  },
];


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
  body: "Same tools for treasurers, plus the paperwork.",
  features: [
    {
      id: "budgets",
      title: "Event budgets",
      summary: "See what's left as expenses come in.",
      detail: "Set a budget per category. Officers get a heads-up before anything runs over.",
      stat: "Per-category limits",
    },
    {
      id: "dues",
      title: "Collect dues",
      summary: "One request. See who's paid.",
      detail: "Each member gets their amount with a GCash or Maya link. Payments tick off on their own.",
      stat: "One link per member",
    },
    {
      id: "export",
      title: "Treasurer export",
      summary: "Liquidation report in one click.",
      detail: "Every expense, receipt and payment as CSV or PDF. No more screenshot hunting.",
      stat: "CSV and PDF",
    },
    {
      id: "roles",
      title: "Roles and approvals",
      summary: "Officers approve big expenses.",
      detail: "Set roles and a limit. Bigger expenses wait for an officer's OK.",
      stat: "Approval limits",
    },
  ],
} as const;

export const utang = {
  id: "utang-tracker",
  title: "Your utang tracker.",
  body: "Who owes what, with reminders you control. Try the demo.",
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
      body: "Pay for the group and everyone's share lands here.",
    },
    youOwe: {
      title: "Nothing you owe. Nice.",
      body: "Expenses you're part of show up here, ready to pay.",
    },
  },
  forgiveHeading: "Forgive an utang",
  forgiveSelectLabel: "Who to forgive",
  remindLabel: (name: string) => `Send reminder to ${name}`,
  remindedNote: (name: string) => `You reminded ${name} today. Next reminder tomorrow.`,
  sentStatus: (name: string) => `Reminder sent to ${name}.`,
  /** Button label once a reminder went out today (button is aria-disabled, note explains when the next one is allowed). */
  sentLabel: (name: string) => `Reminder sent to ${name}`,
  forgive: {
    label: (name: string) => `Forgive ${name}'s utang`,
    confirm: (amount: string) => `Forgive ${amount}`,
    warning: (name: string, amount: string) => `Removes the ${amount} ${name} owes you. Can't be undone.`,
    cancel: "Cancel",
    done: (name: string) => `${name}'s utang was forgiven.`,
  },
};

/** Social proof. All names, orgs and quotes are fictional mock data (the page is labelled a mockup). */
export const proof = {
  id: "loved-by",
  title: "Barkadas already split with Ambag.",
  stat: { value: "12", label: "PUP orgs on the waitlist" },
  stats: [
    { value: "₱1.2M", label: "split in beta" },
    { value: "4,800", label: "reminders sent" },
    { value: "2 min", label: "average settle-up" },
  ],
  testimonials: [
    { quote: "Our Baguio trip settled in one evening. Nobody had to chase anyone.", name: "Rica D.", role: "Barkada treasurer, 4 trips" },
    { quote: "Liquidation used to take a week of screenshots. Now it's one export.", name: "Paolo M.", role: "Treasurer, PUP CompE Society" },
    { quote: "The reminders are so polite my friends actually thank me.", name: "Andeng S.", role: "Always pays first" },
  ],
} as const;

export const pricing = {
  id: "pricing",
  title: "Free for barkadas.",
  body: "Orgs pay a little for the paperwork tools.",
  tiers: [
    {
      id: "barkada",
      name: "Barkada",
      price: "₱0",
      period: "forever",
      blurb: "For trips, dinners and dorm bills.",
      features: ["Unlimited groups and expenses", "Receipt scan", "GCash and Maya settle-up", "Utang tracker and reminders"],
      cta: { label: "Get early access", href: "#early-access" },
      featured: false,
    },
    {
      id: "org",
      name: "Org",
      price: "₱149",
      period: "per month",
      blurb: "For student orgs and events.",
      features: ["Everything in Barkada", "Event budgets and dues", "Treasurer export (CSV, PDF)", "Roles and approvals"],
      cta: { label: "Get early access for your org", href: "#early-access" },
      featured: true,
      badge: "Most popular",
    },
  ],
  note: "Mockup pricing. No payment is collected.",
} as const;

export const faq = {
  id: "faq",
  title: "Questions, answered.",
  body: "The things people ask before they trust an app with money.",
  items: [
    { q: "Does Ambag hold my money?", a: "No. Payments go straight between GCash or Maya accounts. Ambag only keeps the record." },
    { q: "Does everyone need the app?", a: "No. Friends without Ambag get a link with their share and a GCash or Maya button." },
    { q: "What if someone never pays?", a: "Ambag sends polite reminders on your schedule. You can also forgive an utang and move on." },
    { q: "Can we split unevenly?", a: "Yes. Split equally, by item from the receipt, or by custom shares." },
    { q: "Is it free?", a: "Free for barkadas. Orgs pay ₱149 a month for budgets, dues and exports." },
    { q: "Is my data private?", a: "Only people in a group see its expenses. Receipt photos stay in that group." },
  ],
} as const;

export const earlyAccess = {
  id: "early-access",
  title: "Split your next bill with Ambag.",
  body: "Get early access. Barkadas and student orgs first. Takes 30 seconds.",
  steps: ["About you", "Your group"] as const,
  fields: {
    name: { label: "Your name", hint: "First name is fine.", error: "Enter your name so we know who to welcome." },
    mobile: {
      label: "Mobile number",
      hint: "We'll text your invite here.",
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
      hint: "How many people usually split?",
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
    body: (name: string) => `Salamat, ${name}! We'll text you when your spot opens.`,
    again: "Add another group",
  },
};

export const footer = {
  links: [...nav, cta],
  legal: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
  source: { label: "View the code on GitHub", href: "https://github.com/jamesmikkorecario-dev/Ambag" },
  note: site.disclaimer,
};

/** Privacy and Terms pages. Plain language; Ambag is a student portfolio project run by one person. */
export const legal = {
  updated: "December 5, 2026",
  contact: "recariojamesmikko@gmail.com",
  back: "Back to Ambag",
  updatedLabel: "Last updated",
  contactTitle: "Contact",
  privacy: {
    title: "Privacy",
    lede: "Ambag is a student portfolio project. This page says what it stores, who can see it, and how to remove it.",
    sections: [
      {
        heading: "What Ambag stores",
        body: [
          "Your account: your name, email and, if you use one, a password. Passwords are stored hashed by our auth provider; nobody can read them.",
          "If you sign in with Google, Ambag receives your name and email address from Google. Nothing else from your Google account.",
          "What you add: groups, members, expenses, receipt photos, settle-up records, reminders, dues and budgets.",
          "Optional payment details you choose to add: GCash or Maya numbers and a QR code image.",
          "If you turn on reminders, a push subscription for your browser so it can show notifications.",
        ],
      },
      {
        heading: "Who can see it",
        body: [
          "Only members of a group can see that group’s expenses, receipts and balances. Your payment details are visible only to people who share a group with you.",
          "Ambag doesn’t show ads, doesn’t sell data and doesn’t share it with anyone except the services that run the app: Supabase (database, sign-in and file storage, in Singapore) and Vercel (website hosting).",
        ],
      },
      {
        heading: "Money",
        body: ["Ambag never holds, sends or receives money. Payments happen in GCash, Maya or cash, outside Ambag. Ambag only keeps the record you enter."],
      },
      {
        heading: "Deleting your data",
        body: [
          "Email the address below from your account’s email and your account and personal data will be deleted within 7 days. Expenses you shared in a group stay with that group so other members’ balances still add up, but your name is removed from them.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms",
    lede: "Ambag is a free student portfolio project, offered as is. By using it you agree to these terms.",
    sections: [
      {
        heading: "What Ambag is",
        body: [
          "A tool to track shared expenses and who owes whom. It doesn’t move money and isn’t a bank, wallet or payment service. Amounts are only as accurate as what you and your group enter.",
        ],
      },
      {
        heading: "Using it fairly",
        body: [
          "Don’t use Ambag to harass anyone, to store anything illegal, or to try to access groups you’re not a member of.",
          "Accounts that break these rules may be removed.",
        ],
      },
      {
        heading: "No guarantees",
        body: [
          "Ambag may change, have downtime or shut down. Keep your own copy of anything important (groups can export a CSV and a printable report).",
        ],
      },
    ],
  },
};
