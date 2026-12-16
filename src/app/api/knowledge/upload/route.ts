import { KnowledgeSourceType } from "@prisma/client";
import { AdminRole } from "@prisma/client";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { KnowledgeProcessingService } from "@/services/knowledge.service";
import { prisma } from "@/lib/db";

function detectSourceType(fileName: string): KnowledgeSourceType {
  const ext = fileName.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf":
      return KnowledgeSourceType.PDF;
    case "docx":
      return KnowledgeSourceType.DOCX;
    case "csv":
      return KnowledgeSourceType.CSV;
    case "xlsx":
    case "xls":
      return KnowledgeSourceType.XLSX;
    default:
      return KnowledgeSourceType.TXT;
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      const title = (formData.get("title") as string) || file?.name || "Uploaded Document";
      if (!file) return fail("File is required", 400);

      const buffer = Buffer.from(await file.arrayBuffer());
      const sourceType = detectSourceType(file.name);
      const rawContent = await KnowledgeProcessingService.extractTextFromBuffer(
        buffer,
        sourceType
      );

      const doc = await KnowledgeProcessingService.ingestDocument({
        title,
        sourceType,
        rawContent,
        fileName: file.name,
        mimeType: file.type,
      });
      return ok(doc, 201);
    }

    const body = (await request.json()) as {
      type: "URL" | "TEXT" | "FAQ";
      title?: string;
      url?: string;
      content?: string;
      question?: string;
      answer?: string;
      category?: string;
    };

    if (body.type === "URL" && body.url) {
      const rawContent = await KnowledgeProcessingService.extractTextFromUrl(
        body.url
      );
      const doc = await KnowledgeProcessingService.ingestDocument({
        title: body.title || body.url,
        sourceType: KnowledgeSourceType.URL,
        sourceUrl: body.url,
        rawContent,
      });
      return ok(doc, 201);
    }

    if (body.type === "FAQ" && body.question && body.answer) {
      const faq = await prisma.fAQ.create({
        data: {
          question: body.question,
          answer: body.answer,
          category: body.category || "GENERAL",
        },
      });
      const doc = await KnowledgeProcessingService.ingestDocument({
        title: `FAQ: ${body.question}`,
        sourceType: KnowledgeSourceType.FAQ,
        rawContent: `Question: ${body.question}\nAnswer: ${body.answer}`,
      });
      return ok({ faq, document: doc }, 201);
    }

    if (body.content) {
      const doc = await KnowledgeProcessingService.ingestDocument({
        title: body.title || "Manual Knowledge Entry",
        sourceType: KnowledgeSourceType.TXT,
        rawContent: body.content,
      });
      return ok(doc, 201);
    }

    return fail("Invalid knowledge upload payload", 400);
  } catch (err) {
    return handleApiError(err);
  }
}
