import { cookies } from "next/headers";

import { okJson } from "@/lib/api-result";
import { deleteSessionByToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export async function POST() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSessionByToken(token);

  const res = okJson({ signedOut: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(new Date(0)), maxAge: 0 });
  return res;
}
