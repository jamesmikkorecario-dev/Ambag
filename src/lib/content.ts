// Copy deck and demo data. The copy describes the real app at /app; the names and amounts in the phone and utang demos are sample data.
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
  trademark: "GCash and Maya are trademarks of their owners. Ambag doesn't hold or move money.",
  /** Caption under the phone: its names and amounts are made up. */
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

/** Header and footer: into the app (/app shows the sign-in page when signed out). */
export const cta = { label: "Open Ambag", href: "/app" } as const;
export const signInLink = { label: "Sign in", href: "/sign-in" } as const;
/** Sign-up mode of the sign-in page. */
export const signUpHref = "/sign-in?mode=signup";

export const hero = {
  title: "Split the bill, not the barkada.",
  /** Rendered with "not" in accent colour. */
  titleParts: ["Split the bill, ", "not", " the barkada."] as const,
  body: "Track who paid, scan the resibo, and settle up by GCash or Maya. No awkward chats.",
  primary: { label: "Start splitting", href: "/app" },
  secondary: { label: "See how it works", href: "#how-it-works" },
  chipsLabel: "Built in",
  chips: ["QR Ph settle-up", "Receipt scan", "Offline expenses"] as const,
  /** Mobile (below sm) labels for the same chips, so all three fit on one row. */
  chipsShort: ["QR Ph", "Receipt scan", "Offline"] as const,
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
    body: "Log who paid and split it your way. No signal? Add it anyway and it syncs later.",
    points: ["Equal, by item, by share or exact", "Multiple payers", "Add and edit expenses offline"],
  },
  {
    id: "scan",
    step: 2,
    label: "Scan receipt",
    title: "Scan the receipt",
    body: "Ambag reads the receipt on your phone. Check the items, fix any line, then assign.",
    points: ["Items, service charge and tax", "Reads on your phone", "Fix any line before you save"],
  },
  {
    id: "settle",
    step: 3,
    label: "Settle up",
    title: "Settle up with GCash or Maya",
    body: "Ambag finds the fewest payments, then shows the receiver's QR and number. You send it in GCash or Maya.",
    points: ["Fewer transfers", "QR and number, with a Copy button", "Receiver confirms in one tap"],
  },
  {
    id: "utang",
    step: 4,
    label: "Utang tracker",
    title: "Track who still owes",
    body: "See who owes what in every group, and send a friendly reminder in one tap.",
    points: ["Every group, one list", "One-tap reminder message", "Scheduled push if they use Ambag"],
  },
];


/** Phone screen data, one object per stop. The phone draws these; sections never render them. */
export const screens = {
  nav: ["Groups", "Utang", "Profile"],
  overview: {
    back: "All groups",
    title: "Baguio trip",
    subtitle: "Barkada",
    members: "Members",
    headline: "You get back ₱920.00",
    totalLine: "₱12,480.00 spent in total · 4 members",
    add: "Add expense",
    settle: "Settle up",
    expensesTitle: "Expenses",
    expenses: [{ title: "Jollibee run", sub: "Mar 14, 2026 · Paid by Rica", amount: 1096, payer: "Rica" }],
    peopleTitle: "Balances",
    people: [
      { name: "Jo (you)", balance: 920 },
      { name: "Migs", balance: -1240 },
      { name: "Rica", balance: -540 },
      { name: "Andeng", balance: 860 },
    ],
  },
  add: {
    title: "New expense",
    sub: "in Baguio trip",
    scan: "Scan receipt",
    titleLabel: "What was it for?",
    expense: "Samgyup dinner",
    amountLabel: "Amount",
    amount: "3600",
    paidByLabel: "Paid by",
    paidBy: "Jo (you)",
    splitLegend: "Split",
    splitModes: ["Equal", "Shares", "Items", "Exact"],
    activeSplit: 0,
    equalLegend: "Split between",
    shares: [
      { name: "Jo (you)", amount: 900 },
      { name: "Migs", amount: 900 },
      { name: "Rica", amount: 900 },
      { name: "Andeng", amount: 900 },
    ],
    cancel: "Cancel",
    action: "Save expense",
  },
  scan: {
    title: "New expense",
    sub: "in Baguio trip",
    scan: "Scan receipt",
    panelTitle: "Check what we found",
    hint: "You can fix any line after you tap “Use these items”.",
    lines: [
      { item: "Samgyup set A", qty: 1, amount: 1899 },
      { item: "Unli rice", qty: 4, amount: 260 },
      { item: "Iced tea pitcher", qty: 2, amount: 330 },
      { item: "Kimchi fried rice", qty: 1, amount: 285 },
      { item: "Extra pork belly", qty: 1, amount: 499 },
      { item: "Service charge", qty: 1, amount: 327 },
      { item: "Total on receipt", qty: 1, amount: 3600 },
    ],
    another: "Try another photo",
    action: "Use these items",
  },
  settle: {
    back: "Back to group",
    title: "Settle up",
    group: "Baguio trip",
    headline: "You get back ₱920.00",
    yourTitle: "Your payments",
    pay: "Pay Andeng",
    amount: 320,
    numberLabel: "Maya number",
    number: "0917 123 4567",
    sendLabel: "Amount to send",
    copy: "Copy",
    instruction: "Open GCash or Maya, then scan the QR or send to the number.",
    paidNote: "This tells Andeng you paid. Nothing is sent from here.",
    action: "I paid ₱320.00",
  },
  utang: {
    title: "Utang",
    lede: "Who owes you and who you owe, across all your groups.",
    owedLabel: "Friends owe you",
    owed: 1870,
    oweLabel: "You owe",
    owe: 320,
    tabs: ["Owed to you", "You owe"],
    owesYou: "owes you",
    remind: "Remind",
    schedule: "Schedule",
    copied: "Message copied. Paste it in Messenger, Viber or SMS.",
    rows: [
      { name: "Migs", group: "Baguio trip", amount: 1240 },
      { name: "Kat", group: "Org acquaintance party", amount: 450 },
      { name: "Paolo", group: "Thesis printing", amount: 180 },
    ],
  },
} as const;

export const orgs = {
  id: "for-orgs",
  title: "Built for PUP orgs, too.",
  body: "Treasurer tools for student org events, plus the paperwork.",
  features: [
    {
      id: "budgets",
      title: "Event budgets",
      summary: "See what's left as expenses come in.",
      detail: "Set a budget per category. See what's spent against each limit, and what's over.",
      stat: "Per-category limits",
    },
    {
      id: "dues",
      title: "Collect dues",
      summary: "Add the amount, tick off who's paid.",
      detail: "Add a dues amount, like a monthly fee, then tick off who has paid.",
      stat: "Tick-off checklist",
    },
    {
      id: "export",
      title: "Treasurer export",
      summary: "Liquidation report without the screenshot hunt.",
      detail: "Download every expense as CSV, or open a printable report you can save as PDF. Expenses still waiting for approval aren't in the report.",
      stat: "CSV and printable report",
    },
    {
      id: "roles",
      title: "Roles and approvals",
      summary: "Officers approve big expenses.",
      detail: "Set roles and an amount. Expenses from members at or above it wait for an officer's OK.",
      stat: "Approval amount",
    },
  ],
} as const;

export const utang = {
  id: "utang-tracker",
  title: "Your utang tracker.",
  body: "Who owes what across every group, with a one-tap reminder. Try it with sample data.",
  tabs: ["Owed to you", "You owe"] as const,
  owedToYou: [
    { id: "migs", name: "Migs", group: "Baguio trip", days: 5, amount: 1240 },
    { id: "kat", name: "Kat", group: "Org acquaintance party", days: 2, amount: 450 },
    { id: "paolo", name: "Paolo", group: "Thesis printing", days: 9, amount: 180, remindedToday: true },
  ],
  empty: {
    owedToYou: {
      title: "Nobody owes you right now.",
      body: "When a friend owes you from any group, they show up here.",
    },
    youOwe: {
      title: "You're all paid up.",
      body: "Nothing to pay anyone in your groups.",
    },
  },
  remindLabel: (name: string) => `Remind ${name}`,
  remindedNote: (name: string) => `You reminded ${name} today.`,
  sentStatus: (name: string) => `Reminder shared with ${name}.`,
  /** Button label once a reminder went out (button is aria-disabled, note explains why). */
  sentLabel: (name: string) => `Reminded ${name}`,
  forgiveHeading: "Forgive an utang",
  forgiveSelectLabel: "Who to forgive",
  // Mirrors the app: only the person owed can forgive, the whole amount, kept as a record in the group.
  forgive: {
    label: (name: string) => `Forgive ${name}`,
    confirm: (amount: string) => `Forgive ${amount}`,
    warning: (name: string, amount: string) => `Forgive ${name}'s ${amount}? They won't owe you this anymore. The group keeps a record. This can't be undone.`,
    cancel: "Cancel",
    done: (name: string) => `You forgave ${name}'s utang.`,
  },
};

export const pricing = {
  id: "pricing",
  title: "Free for barkadas. Orgs free in beta.",
  body: "Splitting with friends stays free. Org tools are free while Ambag is in beta.",
  // Two plans. `later` is the planned post-beta price, shown struck through; keep it in step with the FAQ "Is it free?" answer.
  plans: [
    {
      id: "barkada",
      name: "Barkada",
      price: "FREE",
      period: "for every barkada",
      blurb: "For trips, dinners and dorm bills with friends.",
      features: [
        "Groups, expenses and four ways to split",
        "Receipt scan",
        "QR and number settle-up for GCash and Maya",
        "Utang tracker and reminders",
        "CSV and printable report",
      ],
      cta: { label: "Start free", href: "/app" },
      fine: "No card needed. Sign up in seconds.",
    },
    {
      id: "org",
      name: "Org",
      price: "₱0",
      period: "while in beta",
      badge: "Beta deal",
      later: "₱49.99",
      laterLabel: "Planned price after beta: ₱49.99 per month.",
      // 49.99 × 12 = 599.88; 49.99 / 30 ≈ 1.67. Keep in step with `later`.
      laterNote: "Join during beta and your org stays free: that’s ₱599.88 a year you keep. After beta, ₱49.99 a month per org, about ₱1.67 per member for a 30-member org.",
      blurb: "For student orgs and their events.",
      features: [
        "Everything in Barkada",
        "Treasurer and officer roles",
        "Budgets per category",
        "Dues tracking",
        "Approvals for big expenses",
      ],
      cta: { label: "Lock in free for my org", href: "/app" },
      fine: "No card needed. Beta orgs keep it free.",
    },
  ],
} as const;

export const faq = {
  id: "faq",
  title: "Questions, answered.",
  body: "The things people ask before they trust an app with money.",
  items: [
    { q: "Does Ambag hold my money?", a: "No. You pay each other in GCash or Maya, outside Ambag. It shows the receiver's QR and number, and keeps the record." },
    { q: "Does everyone need the app?", a: "No. Add friends without Ambag as guests. The owner records their payments, and they can join later with an invite link." },
    { q: "What if someone never pays?", a: "Send a friendly reminder in one tap, or forgive the debt if it isn’t worth chasing. If they use Ambag, you can also schedule a push reminder. On iPhone they need to add Ambag to the Home Screen first." },
    { q: "Does it work offline?", a: "You can add and edit expenses offline, and they sync when you're back online. Settling up, invites and receipt scan need a connection. The first scan also downloads a few MB of reading data." },
    { q: "Can we split unevenly?", a: "Yes. Split equally, by item from the receipt, by shares, or by exact amounts." },
    { q: "Is it free?", a: "Barkada groups are free. Org groups are free while Ambag is in beta; after beta we plan to charge ₱49.99 a month per org, and orgs that join during beta stay free." },
    { q: "Can I reset my password?", a: "Not yet. Pick a password you'll remember, or continue with Google." },
    { q: "Is my data private?", a: "Only people in a group see its expenses. Receipt photos stay in that group." },
  ],
} as const;

export const start = {
  id: "start-splitting",
  title: "Split your next bill with Ambag.",
  body: "Built for PUP orgs and barkadas. Create a free account with your email, or continue with Google.",
  primary: { label: "Create a free account", href: signUpHref },
  secondary: { label: "I already have an account", href: signInLink.href },
};

export const footer = {
  links: [...nav, cta],
  legal: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
  source: { label: "View the code on GitHub", href: "https://github.com/jamesmikkorecario-dev/Ambag" },
  note: site.trademark,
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
          "What you add: groups, members (including guests you add by name), expenses, receipt photos, payment proof images, settle-up records, reminders, dues and budgets.",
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
