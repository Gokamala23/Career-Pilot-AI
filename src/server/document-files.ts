import mammoth from "mammoth";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const formats = {
  ".pdf": { mime: "application/pdf" },
  ".docx": { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  ".txt": { mime: "text/plain" },
  ".png": { mime: "image/png" },
  ".jpg": { mime: "image/jpeg" },
  ".jpeg": { mime: "image/jpeg" },
} as const;

export function safeFileName(name: string) {
  const leaf = name.normalize("NFKC").split(/[\\/]/).at(-1)?.replace(/[\u0000-\u001f\u007f]/g, "").trim() ?? "";
  return leaf.slice(0, 255) || "document";
}

export async function validateDocument(bytes: Uint8Array, fileName: string, declaredMime: string) {
  const ext = fileName.slice(fileName.lastIndexOf(".")).toLowerCase() as keyof typeof formats;
  const format = formats[ext];
  if (!format || bytes.byteLength === 0 || bytes.byteLength > MAX_DOCUMENT_BYTES) throw new Error("Upload a PDF, DOCX, TXT, PNG, or JPEG file up to 10 MB.");
  if (declaredMime && declaredMime !== format.mime && !(format.mime === "image/jpeg" && declaredMime === "image/pjpeg")) throw new Error("The file type does not match its extension.");
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (ext === ".pdf" && new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") throw new Error("The PDF signature is invalid.");
  if (ext === ".png" && !starts(137, 80, 78, 71, 13, 10, 26, 10)) throw new Error("The PNG signature is invalid.");
  if ((ext === ".jpg" || ext === ".jpeg") && !starts(255, 216, 255)) throw new Error("The JPEG signature is invalid.");
  if (ext === ".txt") {
    try { const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); if (text.includes("\0")) throw new Error(); }
    catch { throw new Error("Text files must contain valid UTF-8 text."); }
  }
  if (ext === ".docx") {
    if (!starts(80, 75, 3, 4)) throw new Error("The DOCX signature is invalid.");
    try { await mammoth.extractRawText({ buffer: Buffer.from(bytes) }); } catch { throw new Error("The DOCX file is invalid or unreadable."); }
  }
  return { mimeType: format.mime, extension: ext };
}

export async function extractDocumentText(bytes: Uint8Array, mimeType: string) {
  let text: string;
  if (mimeType === "text/plain") text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  else if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) }); text = result.value;
  } else if (mimeType === "application/pdf") {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const pdf = await pdfjs.getDocument({ data: bytes, useWorkerFetch: false, isEvalSupported: false }).promise;
    const pages: string[] = [];
    for (let index = 1; index <= Math.min(pdf.numPages, 100); index++) {
      const page = await pdf.getPage(index); const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
    }
    text = pages.join("\n");
  } else throw new Error("Text extraction is available for PDF, DOCX, and TXT documents.");
  return text.replace(/\u0000/g, "").slice(0, 30_000);
}
