/** Copy for the signed-in shell. */
export const shell = { skipLink: "Skip to content" };

/** Copy for the group home's expense list paging. */
export const expenseList = {
  showingLatest: (shown: number, total: number) => `Showing the latest ${shown} of ${total} expenses.`,
  showAll: (total: number) => `Show all ${total}`,
};
