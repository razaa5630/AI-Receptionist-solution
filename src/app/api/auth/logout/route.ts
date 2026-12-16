import { ok } from "@/lib/api-response";
import { clearSessionCookie, getSessionUser } from "@/lib/security/auth";
import { recordAuditLog } from "@/lib/security/audit";

export async function POST() {
  const user = await getSessionUser();
  await clearSessionCookie();
  if (user) {
    await recordAuditLog({
      actorId: user.userId,
      actorEmail: user.email,
      action: "ADMIN_LOGOUT",
      resource: "AdminUser",
      resourceId: user.userId,
    });
  }
  return ok({ loggedOut: true });
}
