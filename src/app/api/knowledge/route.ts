import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { KnowledgeProcessingService } from "@/services/knowledge.service";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    if (q) {
      const results = await KnowledgeProcessingService.searchKnowledge(q, 5);
      return ok({ query: q, results });
    }

    const [documents, faqs] = await Promise.all([
      prisma.knowledgeDocument.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.fAQ.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return ok({ documents, faqs });
  } catch (err) {
    return handleApiError(err);
  }
}
