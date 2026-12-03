/** Fixed expense categories for org groups. An expense stores one as text; null means Uncategorized. */
export const ORG_CATEGORIES = ["Food", "Venue", "Transport", "Supplies", "Printing", "Prizes", "Other"] as const;
export type OrgCategory = (typeof ORG_CATEGORIES)[number];
