import { labelHtml, type Label } from '../label';
import type { LabelDesign } from '../types';

/** One label drawn at `scale` times its real size. */
export function LabelPreview({ label, design, mm, scale }: { label: Label; design: LabelDesign; mm: { width: number; height: number }; scale: number }) {
  return <div role="img" aria-label={`Label for ${label.name}`} dangerouslySetInnerHTML={{ __html: labelHtml(label, design, mm, scale) }} />;
}
