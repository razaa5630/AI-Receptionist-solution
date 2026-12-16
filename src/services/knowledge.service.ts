import { KnowledgeSourceType, KnowledgeStatus } from "@prisma/client";
import OpenAI from "openai";
import * as cheerio from "cheerio";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { prisma } from "@/lib/db";

const EMBEDDING_MODEL = "text-embedding-3-small";

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

export function chunkText(text: string, maxChars = 1000, overlap = 150): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(start + maxChars, cleaned.length);
    if (end < cleaned.length) {
      const lastBreak = Math.max(
        cleaned.lastIndexOf("\n\n", end),
        cleaned.lastIndexOf(". ", end)
      );
      if (lastBreak > start + maxChars * 0.4) {
        end = lastBreak + 1;
      }
    }
    const slice = cleaned.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end >= cleaned.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

export class KnowledgeProcessingService {
  static async extractTextFromBuffer(
    buffer: Buffer,
    sourceType: KnowledgeSourceType
  ): Promise<string> {
    switch (sourceType) {
      case "TXT":
        return buffer.toString("utf8");
      case "CSV": {
        const wb = XLSX.read(buffer, { type: "buffer" });
        return wb.SheetNames.map((name) =>
          XLSX.utils.sheet_to_csv(wb.Sheets[name])
        ).join("\n\n");
      }
      case "XLSX": {
        const wb = XLSX.read(buffer, { type: "buffer" });
        return wb.SheetNames.map((name) => {
          const csv = XLSX.utils.sheet_to_csv(wb.Sheets[name]);
          return `Sheet: ${name}\n${csv}`;
        }).join("\n\n");
      }
      case "DOCX": {
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
      }
      case "PDF": {
        // Dynamic import to avoid pdf-parse test-file loading issue on import
        const pdfParseModule = await import("pdf-parse");
        const pdfParse = pdfParseModule.default || pdfParseModule;
        const parsed = await pdfParse(buffer);
        return parsed.text;
      }
      default:
        return buffer.toString("utf8");
    }
  }

  static async extractTextFromUrl(url: string): Promise<string> {
    const parsedUrl = new URL(url);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Only HTTP/HTTPS URLs are supported");
    }
    const res = await fetch(url, {
      headers: { "User-Agent": "CompanyAIReceptionist-KnowledgeIndexer/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch URL (${res.status})`);
    }
    const html = await res.text();
    const $ = cheerio.load(html);
    $("script, style, noscript, svg, nav, footer").remove();
    const title = $("title").text().trim();
    const bodyText = $("body").text().replace(/\s+/g, " ").trim();
    return title ? `${title}\n\n${bodyText}` : bodyText;
  }

  static async generateEmbedding(text: string): Promise<number[] | null> {
    const client = getOpenAIClient();
    if (!client) return null;
    const res = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text.slice(0, 8000),
    });
    return res.data[0]?.embedding ?? null;
  }

  static async ingestDocument(params: {
    title: string;
    sourceType: KnowledgeSourceType;
    rawContent: string;
    sourceUrl?: string;
    fileName?: string;
    mimeType?: string;
  }) {
    const doc = await prisma.knowledgeDocument.create({
      data: {
        title: params.title,
        sourceType: params.sourceType,
        sourceUrl: params.sourceUrl,
        fileName: params.fileName,
        mimeType: params.mimeType,
        rawContent: params.rawContent,
        status: KnowledgeStatus.PROCESSING,
      },
    });

    try {
      const chunks = chunkText(params.rawContent);
      if (chunks.length === 0) {
        throw new Error("No extractable text found in document");
      }

      for (let i = 0; i < chunks.length; i++) {
        const content = chunks[i];
        const embedding = await this.generateEmbedding(content);
        const created = await prisma.knowledgeChunk.create({
          data: {
            documentId: doc.id,
            chunkIndex: i,
            content,
            tokenCount: Math.ceil(content.length / 4),
          },
        });

        if (embedding) {
          const vectorLiteral = `[${embedding.join(",")}]`;
          await prisma.$executeRawUnsafe(
            `UPDATE "KnowledgeChunk" SET embedding = $1::vector WHERE id = $2`,
            vectorLiteral,
            created.id
          );
        }
      }

      return prisma.knowledgeDocument.update({
        where: { id: doc.id },
        data: {
          status: KnowledgeStatus.INDEXED,
          chunkCount: chunks.length,
          lastIndexedAt: new Date(),
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Indexing failed";
      await prisma.knowledgeDocument.update({
        where: { id: doc.id },
        data: {
          status: KnowledgeStatus.FAILED,
          errorMessage: message,
        },
      });
      throw err;
    }
  }

  static async reindexDocument(documentId: string) {
    const doc = await prisma.knowledgeDocument.findUnique({
      where: { id: documentId },
    });
    if (!doc || !doc.rawContent) {
      throw new Error("Document not found or has no raw content");
    }
    await prisma.knowledgeChunk.deleteMany({ where: { documentId } });

    const chunks = chunkText(doc.rawContent);
    for (let i = 0; i < chunks.length; i++) {
      const content = chunks[i];
      const embedding = await this.generateEmbedding(content);
      const created = await prisma.knowledgeChunk.create({
        data: {
          documentId: doc.id,
          chunkIndex: i,
          content,
          tokenCount: Math.ceil(content.length / 4),
        },
      });
      if (embedding) {
        const vectorLiteral = `[${embedding.join(",")}]`;
        await prisma.$executeRawUnsafe(
          `UPDATE "KnowledgeChunk" SET embedding = $1::vector WHERE id = $2`,
          vectorLiteral,
          created.id
        );
      }
    }

    return prisma.knowledgeDocument.update({
      where: { id: doc.id },
      data: {
        status: KnowledgeStatus.INDEXED,
        chunkCount: chunks.length,
        errorMessage: null,
        lastIndexedAt: new Date(),
      },
    });
  }

  static async searchKnowledge(query: string, limit = 5): Promise<
    Array<{
      id: string;
      documentId: string;
      title: string;
      sourceType: string;
      content: string;
      score: number;
    }>
  > {
    const embedding = await this.generateEmbedding(query);

    if (embedding) {
      const vectorLiteral = `[${embedding.join(",")}]`;
      const rows = await prisma.$queryRawUnsafe<
        Array<{
          id: string;
          documentId: string;
          title: string;
          sourceType: string;
          content: string;
          score: number;
        }>
      >(
        `SELECT kc.id, kc."documentId", kd.title, kd."sourceType"::text AS "sourceType", kc.content,
                1 - (kc.embedding <=> $1::vector) AS score
         FROM "KnowledgeChunk" kc
         JOIN "KnowledgeDocument" kd ON kd.id = kc."documentId"
         WHERE kd.status = 'INDEXED' AND kc.embedding IS NOT NULL
         ORDER BY kc.embedding <=> $1::vector
         LIMIT $2`,
        vectorLiteral,
        limit
      );
      if (rows.length > 0) return rows;
    }

    // Keyword fallback when OpenAI embeddings are not yet configured
    const words = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 5);

    if (words.length === 0) return [];

    const chunks = await prisma.knowledgeChunk.findMany({
      where: {
        document: { status: KnowledgeStatus.INDEXED },
        OR: words.map((w) => ({
          content: { contains: w, mode: "insensitive" },
        })),
      },
      include: { document: { select: { title: true, sourceType: true } } },
      take: limit,
    });

    return chunks.map((c) => ({
      id: c.id,
      documentId: c.documentId,
      title: c.document.title,
      sourceType: c.document.sourceType,
      content: c.content,
      score: 0.5,
    }));
  }
}
