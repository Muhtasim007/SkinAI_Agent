export function isAdminUser(user: any): boolean {
  const role = String(user?.role ?? "").toLowerCase();

  const roles = Array.isArray(user?.roles)
    ? user.roles.map((r: unknown) => String(r).toLowerCase())
    : [];

  const permissions = Array.isArray(user?.permissions)
    ? user.permissions.map((p: unknown) => String(p).toLowerCase())
    : [];

  return (
    role === "admin" ||
    user?.isAdmin === true ||
    roles.includes("admin") ||
    permissions.includes("admin")
  );
}
