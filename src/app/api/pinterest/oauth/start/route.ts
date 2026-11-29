import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { randomToken } from "@/lib/crypto";
import { env } from "@/lib/env";
import { apiConfigured, authorizeUrl } from "@/lib/pinterest/api";

export async function GET() {
  await requireAdmin();
  if (!apiConfigured()) redirect("/admin/pinterest");
  const state = randomToken();
  (await cookies()).set("pinterest_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.siteUrl.startsWith("https://"),
    path: "/api/pinterest/oauth",
    maxAge: 600,
  });
  redirect(authorizeUrl(state));
}
