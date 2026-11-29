import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { safeEqual } from "@/lib/crypto";
import { exchangeCode } from "@/lib/pinterest/api";

export async function GET(request: Request) {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  const expected = store.get("pinterest_state")?.value ?? "";
  store.delete({ name: "pinterest_state", path: "/api/pinterest/oauth" });

  const code = params.get("code");
  if (!code || !expected || !safeEqual(params.get("state") ?? "", expected)) {
    redirect("/admin/pinterest?meldung=abgebrochen");
  }
  let result = "verbunden";
  try {
    await exchangeCode(code);
  } catch (error) {
    console.error("[Pinterest OAuth]", error);
    result = "fehler";
  }
  redirect(`/admin/pinterest?meldung=${result}`);
}
