import { redirect } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";
import { isAdmin } from "@/lib/admin-auth";
import { getPublicSettings } from "@/lib/settings";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const s = await getPublicSettings();
  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
      <AdminNav brand={s.brandName} />
      <div className="min-w-0 flex-1 lg:overflow-y-auto">{children}</div>
    </div>
  );
}
