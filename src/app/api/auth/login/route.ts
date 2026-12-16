import { z } from "zod";
import { prisma } from "@/lib/db";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { setSessionCookie, verifyPassword, hashPassword } from "@/lib/security/auth";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/lib/security/audit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return fail("Too many login attempts. Please wait a minute.", 429);
    }

    const body = loginSchema.parse(await request.json());
    const email = body.email.trim().toLowerCase();

    // Auto-create default admin if AdminUser table is empty
    const adminCount = await prisma.adminUser.count();
    if (adminCount === 0) {
      const defaultHash = await hashPassword("Admin@123456");
      await prisma.adminUser.create({
        data: {
          email: "admin@company.local",
          name: "Company Administrator",
          passwordHash: defaultHash,
          role: "ADMIN",
          isActive: true,
        },
      });
    }

    const user = await prisma.adminUser.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      return fail("Invalid email or password", 401);
    }

    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      return fail("Invalid email or password", 401);
    }

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: "ADMIN_LOGIN",
      resource: "AdminUser",
      resourceId: user.id,
      ipAddress: ip,
    });

    return ok({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
