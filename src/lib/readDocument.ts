/**
 * Reads the text out of an uploaded file, in the browser. Nothing is uploaded for this step.
 * The PDF and Word readers are loaded only when a file of that type is added, so they do not
 * slow the rest of the site.
 */

const ext = (name: string) => name.slice(name.lastIndexOf(".")).toLowerCase();

export class ReadError extends Error {}

async function readPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      text += item.str;
      text += item.hasEOL ? "\n" : " ";
    }
    pages.push(text.replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " ").trim());
  }
  const all = pages.join("\n\n").trim();
  if (all.length < 20) throw new ReadError("This PDF has no selectable text. It may be a scan. Try a text-based PDF.");
  return all;
}

async function readDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth/mammoth.browser");
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const text = value.trim();
  if (text.length < 5) throw new ReadError("No text was found in this Word file.");
  return text;
}

export async function readDocument(file: File): Promise<string> {
  const type = ext(file.name);
  if (type === ".txt" || type === ".md") return file.text();
  if (type === ".pdf") return readPdf(file);
  if (type === ".docx") return readDocx(file);
  if (type === ".doc") throw new ReadError("Old .doc files can't be read. Save it as .docx or PDF and add it again.");
  throw new ReadError("Unsupported file type.");
}
