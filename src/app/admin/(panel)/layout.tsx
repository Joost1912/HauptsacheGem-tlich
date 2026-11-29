import { AdminNav } from "@/components/admin/Nav";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const row = await queryOne<{ n: number }>("SELECT count(*)::int AS n FROM posts WHERE status = 'new'");
  return (
    <div className="min-h-screen">
      <AdminNav openDrafts={row?.n ?? 0} />
      <main className="px-4 py-8 sm:px-8 lg:ml-64">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
