import JsBarcode from 'jsbarcode';
import type { LabelDesign } from './types';

export interface Label {
  code: string;
  name: string;
  price: number;
  department: string;
  /** The "Color / Size" line. */
  variant: string;
  footer: string;
}

export const PX_PER_MM = 3.7795;

/** A barcode as SVG markup. Returns an empty string for a code the format cannot hold. */
export function barcodeSvg(code: string, height: number, barWidth = 1.2): string {
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    JsBarcode(svg, code, { format: 'CODE128', displayValue: false, height, width: barWidth, margin: 0 });
    return svg.outerHTML;
  } catch {
    return '';
  }
}

/** The HTML of one label. `scale` makes it bigger for the preview. */
export function labelHtml(label: Label, design: LabelDesign, mm: { width: number; height: number }, scale = 1): string {
  const px = (n: number) => `${(n * scale).toFixed(2)}px`;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const f = design.fontSize;
  const line = (text: string, size: number, bold = false) =>
    `<div style="font-size:${px(size)};line-height:1.15;${bold ? 'font-weight:700;' : ''}white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(text)}</div>`;
  const parts = [
    design.lines.department ? line(label.department, f.department) : '',
    design.lines.branch ? line(design.branchName, f.branch, true) : '',
    design.lines.name ? line(label.name, f.name) : '',
    label.variant ? line(label.variant, f.name) : '',
    barcodeSvg(label.code, Math.max(12, mm.height * PX_PER_MM * 0.3), 1.1).replace('<svg', `<svg style="width:100%;height:${px(mm.height * PX_PER_MM * 0.3)}" preserveAspectRatio="none"`),
    line(label.code, f.code),
    design.lines.price ? line(`Price: ${label.price}`, f.price, true) : '',
    design.lines.footer && label.footer ? line(label.footer, f.footer) : '',
  ];
  return `<div class="label" style="width:${px(mm.width * PX_PER_MM)};height:${px(mm.height * PX_PER_MM)};overflow:hidden;padding:${px(2)};text-align:center;font-family:sans-serif;color:#000;background:#fff">${parts.join('')}</div>`;
}

export interface SheetSettings {
  columns: number;
  rows: number;
  paperWidth: number;
  paperHeight: number;
  marginTop: number;
  marginBottom: number;
  marginSide: number;
  blankRows: number;
  gapAfterItem: boolean;
}

export const A4_SHEET: SheetSettings = { columns: 4, rows: 11, paperWidth: 210, paperHeight: 297, marginTop: 0, marginBottom: 0, marginSide: 2, blankRows: 1, gapAfterItem: true };

/** The size of one label on the sheet, in mm. */
export const cellSize = (s: SheetSettings) => ({
  width: (s.paperWidth - s.marginSide * 2) / s.columns,
  height: (s.paperHeight - s.marginTop - s.marginBottom) / s.rows,
});

function openPrintWindow(body: string, pageCss: string): boolean {
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(`<!doctype html><title>Labels</title><style>${pageCss} body{margin:0}</style>${body}`);
  win.document.close();
  win.focus();
  win.print();
  return true;
}

/** Labels one per page, for a roll printer. Returns false if the browser blocked the window. */
export function printRoll(labels: Label[], design: LabelDesign, mm: { width: number; height: number }): boolean {
  const pages = labels.map((l) => `<div style="page-break-after:always">${labelHtml(l, design, mm)}</div>`).join('');
  return openPrintWindow(pages, `@page{size:${mm.width}mm ${mm.height}mm;margin:0}`);
}

/** Labels in rows and columns on one or more sheets. */
export function printSheet(labels: Label[], design: LabelDesign, sheet: SheetSettings): boolean {
  const mm = cellSize(sheet);
  const per = sheet.columns * sheet.rows;
  const cells: string[] = [];
  for (let i = 0; i < sheet.blankRows * sheet.columns; i++) cells.push('<div></div>');
  for (const l of labels) cells.push(labelHtml(l, design, mm));
  const sheets: string[] = [];
  for (let i = 0; i < cells.length; i += per) {
    sheets.push(`<div style="display:grid;grid-template-columns:repeat(${sheet.columns},${mm.width}mm);grid-auto-rows:${mm.height}mm;padding:${sheet.marginTop}mm ${sheet.marginSide}mm ${sheet.marginBottom}mm;page-break-after:always">${cells.slice(i, i + per).join('')}</div>`);
  }
  return openPrintWindow(sheets.join(''), `@page{size:${sheet.paperWidth}mm ${sheet.paperHeight}mm;margin:0}`);
}
