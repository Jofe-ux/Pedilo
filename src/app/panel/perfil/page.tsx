import { getContext } from "@/lib/panel";
import { AccountForm } from "@/components/account-form";

export const instant = false;

export default async function ProfilePage() {
  const { user } = await getContext();
  return <AccountForm email={user.email ?? ""} name={user.name ?? ""} isAdmin={false} />;
}
