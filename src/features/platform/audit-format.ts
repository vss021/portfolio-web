/** Human labels for audit actions. Unknown actions fall back to a readable form of the key. */
const LABELS: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.logout": "Signed out",
  "auth.logout_all": "Signed out of all devices",
  "auth.password_changed": "Changed password",
  "auth.password_reset": "Reset password",
  "auth.password_reset_requested": "Requested a password reset",
  "tenant.status_changed": "Changed workspace status",
  "tenant.settings_updated": "Updated workspace settings",
  "tenant_key.issued": "Issued a site key",
  "tenant_key.rotated": "Rotated the site key",
  "tenant_key.revoked": "Revoked a site key",
  "tenant_key.origins_updated": "Changed allowed sites",
  "content.created": "Created content",
  "content.updated": "Updated content",
  "content.published": "Published content",
  "content.unpublished": "Unpublished content",
  "content.deleted": "Deleted content",
  "content.reordered": "Reordered content",
  "portfolio_profile.updated": "Updated the portfolio profile",
  "project.images_added": "Added project images",
  "project.image_removed": "Removed a project image",
  "project.banners_added": "Added project banner images",
  "project.banner_removed": "Removed a project banner image",
  "project.cover_changed": "Changed a project’s cover image",
  "message.deleted": "Deleted a message",
  "account.profile_updated": "Updated their account",
  "lead.created": "New booking request",
  "lead.stage_changed": "Moved a lead",
  "lead.updated": "Updated a lead",
  "lead.note_added": "Added a lead note",
  "lead.note_updated": "Edited a lead note",
  "lead.note_deleted": "Deleted a lead note",
  "lead.activity_added": "Logged lead activity",
  "lead.invitation_resent": "Resent an invitation",
  "lead.invitation_accepted": "Accepted the invitation",
  "user.super_admin_bootstrapped": "Created the first super admin",
  "user.role_changed": "Changed a user’s role",
};

/** Known actions, for filters. */
export const KNOWN_AUDIT_ACTIONS = Object.keys(LABELS).sort();

export const describeAuditAction = (action: string): string => {
  const known = LABELS[action];
  if (known) return known;
  const text = action.replace(/[._]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Who did it, for display. */
export const describeActor = (event: {
  actorType: "user" | "system" | "api_key";
  actor: { name: string; email: string } | null;
}): string =>
  event.actor?.name ||
  event.actor?.email ||
  (event.actorType === "system" ? "System" : event.actorType === "api_key" ? "Public site" : "Unknown user");
