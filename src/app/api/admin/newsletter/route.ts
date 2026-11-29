import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  await requireAdmin();
  const rows = await query<{ email: string; confirmed_at: Date }>(
    "SELECT email, confirmed_at FROM subscribers WHERE confirmed_at IS NOT NULL ORDER BY confirmed_at",
  );
  // Zellen, die mit = + - @ beginnen, würden Tabellenprogramme als Formel ausführen
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const csv = ["E-Mail;Bestätigt am", ...rows.map((r) => `${cell(r.email)};${cell(new Date(r.confirmed_at).toISOString())}`)].join("\r\n");
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="newsletter.csv"',
      "Cache-Control": "no-store",
    },
  });
}
