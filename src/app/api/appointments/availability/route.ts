import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { AppointmentService } from "@/services/appointment.service";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const date =
      searchParams.get("date") || new Date().toISOString().slice(0, 10);
    const serviceId = searchParams.get("serviceId");
    const staffId = searchParams.get("staffId");

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return fail("Invalid date format. Expected YYYY-MM-DD", 400);
    }

    const availability = await AppointmentService.checkAvailability({
      date,
      serviceId,
      staffId,
    });
    return ok(availability);
  } catch (err) {
    return handleApiError(err);
  }
}
