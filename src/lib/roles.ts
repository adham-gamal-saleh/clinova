export const ROLE_LABELS: Record<string, string> = {
  owner: "مالك الحساب",
  admin: "مدير العيادة",
  doctor: "طبيب",
  receptionist: "موظف استقبال",
};

export const ASSIGNABLE_ROLES = [
  "admin",
  "doctor",
  "receptionist",
  "owner",
] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function isAdminRole(role: string): boolean {
  return role === "owner" || role === "admin";
}

export function isAssignableRole(role: string): role is AssignableRole {
  return (ASSIGNABLE_ROLES as readonly string[]).includes(role);
}
