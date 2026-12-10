import { joinPages, type DocPage } from "./sections";

/**
 * Reads the text out of an uploaded file, in the browser. Nothing is uploaded for this step.
 * The PDF and Word readers are loaded only when a file of that type is added, so they do not
 * slow the rest of the site. PDFs are read page by page so every section keeps its page number
 * (DOC-01); one page is held at a time, so large files do not have to fit in memory as text twice.
 */

const ext = (name: string) => name.slice(name.lastIndexOf(".")).toLowerCase();

export class ReadError extends Error {}

async function readPdf(file: File): Promise<DocPage[]> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: DocPage[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      text += item.str;
      text += item.hasEOL ? "\n" : " ";
    }
    page.cleanup();
    text = text.replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " ").trim();
    if (text) pages.push({ page: n, text });
  }
  await doc.cleanup();
  if (joinPages(pages).length < 20) throw new ReadError("This PDF has no selectable text. It may be a scan. Try a text-based PDF.");
  return pages;
}

async function readDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth/mammoth.browser");
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const text = value.trim();
  if (text.length < 5) throw new ReadError("No text was found in this Word file.");
  return text;
}

/** The text of a file page by page. Word and text files have no page numbers, so they come back as one part. */
export async function readDocumentPages(file: File): Promise<DocPage[]> {
  const type = ext(file.name);
  if (type === ".txt" || type === ".md") return [{ text: await file.text() }];
  if (type === ".pdf") return readPdf(file);
  if (type === ".docx") return [{ text: await readDocx(file) }];
  if (type === ".doc") throw new ReadError("Old .doc files can't be read. Save it as .docx or PDF and add it again.");
  throw new ReadError("Unsupported file type.");
}

/** The whole text of a file. */
export async function readDocument(file: File): Promise<string> {
  return joinPages(await readDocumentPages(file));
}
