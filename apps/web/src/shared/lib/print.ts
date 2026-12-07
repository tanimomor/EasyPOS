/** Escape text for html we write ourselves. */
export const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Open a small window with `body` and print it. False when the browser blocked the window. */
export function printDocument(title: string, body: string): boolean {
  const w = window.open('', '_blank', 'width=520,height=640');
  if (!w) return false;
  w.document.write(`<!doctype html><title>${esc(title)}</title><body style="font-family:sans-serif;padding:16px">${body}</body>`);
  w.document.close();
  w.focus();
  w.print();
  return true;
}

export const POPUP_BLOCKED = 'The browser blocked the print window. Allow pop-ups for this page.';
