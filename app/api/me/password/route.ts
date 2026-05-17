import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  let body: { oldPassword?: string; newPassword?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const oldPassword = typeof body.oldPassword === "string" ? body.oldPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!oldPassword.length || !newPassword.length) {
    return errJson("INVALID_BODY", "Passwords required", 400);
  }
  if (newPassword.length < 10) {
    return errJson("WEAK_PASSWORD", "Password too short", 400);
  }

  const full = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!full) return errJson("NOT_FOUND", "Account missing", 404);

  const ok = await verifyPassword(oldPassword, full.passwordHash);
  if (!ok) {
    return errJson("WRONG_PASSWORD", "Current password is incorrect", 400);
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  return okJson({ ok: true });
}
