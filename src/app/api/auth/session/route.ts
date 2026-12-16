import { ok } from "@/lib/api-response";
import { getSessionUser } from "@/lib/security/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return ok({ authenticated: false, user: null });
  }
  return ok({ authenticated: true, user });
}
