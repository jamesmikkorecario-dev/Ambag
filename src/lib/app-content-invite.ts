/** Copy for invite links and joining: resetting links, the join page preview, and a taken member name. */
export const inviteLinks = {
  reset: "Reset invite link",
  resetPrompt: "Stop every invite link for this group from working? People who haven’t joined yet will need a new one.",
  resetConfirm: "Yes, reset",
  resetting: "Resetting…",
  resetDone: "All old invite links stopped working. Create a new one to invite someone.",
  resetError: "Couldn’t reset the links. Try again.",
  resetForbidden: "Only an owner or treasurer can reset invite links.",
  cancel: "Cancel",
  duplicateName: "Someone in the group already has that name. Pick another one.",
};

export const joinPreview = {
  title: (group: string) => `Join ${group}?`,
  body: (inviter: string | null) =>
    `${inviter ? `${inviter} invited you.` : "You were invited."} You’ll see its expenses and balances once you join.`,
  removed: "You were removed from this group, so this link can’t be used. Ask an owner if you think that’s a mistake.",
  expired: "This invite link has expired, was reset, or was already used. Ask for a new one.",
};
