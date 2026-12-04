import { JSDOM } from "jsdom";
import createDOMPurify from "dompurify";

let purifier: ReturnType<typeof createDOMPurify> | null = null;

function getPurifier() {
  if (!purifier) {
    const window = new JSDOM("").window;
    purifier = createDOMPurify(window as unknown as Parameters<typeof createDOMPurify>[0]);
  }
  return purifier;
}

/**
 * Sanitize untrusted HTML on the server using JSDOM + DOMPurify.
 * Safe to call in Server Actions and Route Handlers without bundling JSDOM into client code.
 */
export function sanitizeHtmlServer(html: string): string {
  if (!html) return "";
  return getPurifier().sanitize(html);
}
