export function displayHandle(u: { displayName: string | null; username: string }) {
  const d = u.displayName?.trim();
  return d?.length ? d : u.username;
}
