import { errJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { requireAdmin as hasAdminAccess } from "@/lib/permissions";

export async function getAdminActor() {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false as const, res: errJson("UNAUTHORIZED", "Authentication required", 401) };
  }
  if (!hasAdminAccess(user)) {
    return { ok: false as const, res: errJson("FORBIDDEN", "Administrator access required", 403) };
  }
  return { ok: true as const, user };
}
