import { getDynamicClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { AccountForm } from "@/components/account-form";

export const instant = false;

export default async function AccountPage() {
  const supabase = await getDynamicClient();
  const user = await getSessionUser(supabase);
  return <AccountForm email={user?.email ?? ""} name={user?.name ?? ""} isAdmin />;
}
