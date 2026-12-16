import { z } from "zod";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { ReceptionistService } from "@/services/receptionist.service";

const testSchema = z.object({
  message: z.string().min(1),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .optional(),
});

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = testSchema.parse(await request.json());
    const result = await ReceptionistService.processMessage({
      message: body.message,
      history: body.history,
      source: "ADMIN_TEST",
    });
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
