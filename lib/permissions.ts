import type { UserRole } from "@prisma/client";

/** Full system / relay operations */
export function requireOwner(user: { role: UserRole } | null | undefined): boolean {
  return user?.role === "OWNER";
}

/** Admin panel & platform moderation (OWNER + ADMIN) */
export function requireAdmin(user: { role: UserRole } | null | undefined): boolean {
  return user?.role === "OWNER" || user?.role === "ADMIN";
}

export function requireRole(
  user: { role: UserRole } | null | undefined,
  ...roles: UserRole[]
): boolean {
  return Boolean(user && roles.includes(user.role));
}

export function canModerate(role: UserRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canManageChannels(role: UserRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canManageUsers(role: UserRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canPinInSpace(role: UserRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canModerateVault(role: UserRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canIssuePlatformInvites(role: UserRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

/** ADMIN cannot change OWNER or other ADMIN; only OWNER may assign ADMIN/OWNER. */
export function validatePlatformRoleAssignment(
  actorRole: UserRole,
  targetRole: UserRole,
  nextRole: UserRole,
): string | null {
  if (actorRole === "OWNER") return null;
  if (actorRole !== "ADMIN") return "Forbidden";
  if (targetRole === "OWNER" || targetRole === "ADMIN") {
    return "Only the owner may modify this account";
  }
  if (nextRole === "OWNER" || nextRole === "ADMIN") {
    return "Only the owner may assign this role";
  }
  return null;
}

export function validateActorCanModerateUser(
  actorRole: UserRole,
  targetRole: UserRole,
): string | null {
  if (actorRole === "OWNER") return null;
  if (actorRole !== "ADMIN") return "Forbidden";
  if (targetRole === "OWNER" || targetRole === "ADMIN") {
    return "Insufficient privilege for this account";
  }
  return null;
}
