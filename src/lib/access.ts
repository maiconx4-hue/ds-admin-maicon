import { supabase } from "@/integrations/supabase/client";

export type Access = { email: string; authorized: boolean; isAdmin: boolean };

/** Reads the signed-in user's roles (granted only via the admin-managed authorized_emails list). */
export async function getAccess(): Promise<Access | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const roles = (data ?? []).map((r) => r.role);
  return { email: user.email ?? "", authorized: roles.length > 0, isAdmin: roles.includes("admin") };
}
