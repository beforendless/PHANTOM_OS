import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { findValidSession, SESSION_COOKIE } from "@/lib/session";

export async function getCurrentUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const sess = await findValidSession(token);
  if (!sess) return null;
  return sess.user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
