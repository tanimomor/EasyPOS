import { Calculator as CalculatorIcon, Delete, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useCalculator } from './calculator-store';

type Op = '+' | '-' | '×' | '÷';

const compute = (a: number, b: number, op: Op): number => {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '×') return a * b;
  return b === 0 ? 0 : a / b;
};

const KEYS: Array<Array<{ label: string; kind: 'num' | 'op' | 'dot' | 'clear' | 'back' | 'percent' | 'equals' }>> = [
  [{ label: 'C', kind: 'clear' }, { label: '⌫', kind: 'back' }, { label: '%', kind: 'percent' }, { label: '÷', kind: 'op' }],
  [{ label: '7', kind: 'num' }, { label: '8', kind: 'num' }, { label: '9', kind: 'num' }, { label: '×', kind: 'op' }],
  [{ label: '4', kind: 'num' }, { label: '5', kind: 'num' }, { label: '6', kind: 'num' }, { label: '-', kind: 'op' }],
  [{ label: '1', kind: 'num' }, { label: '2', kind: 'num' }, { label: '3', kind: 'num' }, { label: '+', kind: 'op' }],
  [{ label: '0', kind: 'num' }, { label: '.', kind: 'dot' }, { label: '=', kind: 'equals' }],
];

/** A small floating calculator, dragged by its header; opened from the topbar. */
export function CalculatorWidget() {
  const close = useCalculator((s) => s.close);
  const [pos, setPos] = useState({ x: window.innerWidth - 300, y: 76 });
  const dragFrom = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState<Op | null>(null);
  const [fresh, setFresh] = useState(true);

  const onPointerDown = (e: React.PointerEvent) => {
    dragFrom.current = { x: e.clientX, y: e.clientY, left: pos.x, top: pos.y };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragFrom.current) return;
    const from = dragFrom.current;
    setPos({ x: from.left + (e.clientX - from.x), y: from.top + (e.clientY - from.y) });
  };
  const onPointerUp = () => {
    dragFrom.current = null;
  };

  const press = (label: string, kind: (typeof KEYS)[number][number]['kind']) => {
    if (kind === 'clear') {
      setDisplay('0');
      setStored(null);
      setOperator(null);
      setFresh(true);
      return;
    }
    if (kind === 'back') {
      setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'));
      return;
    }
    if (kind === 'percent') {
      setDisplay((d) => String(Number(d) / 100));
      return;
    }
    if (kind === 'num') {
      setDisplay((d) => (fresh ? label : d === '0' ? label : d + label));
      setFresh(false);
      return;
    }
    if (kind === 'dot') {
      setDisplay((d) => (fresh ? '0.' : d.includes('.') ? d : d + '.'));
      setFresh(false);
      return;
    }
    if (kind === 'op') {
      const value = Number(display);
      if (operator !== null && stored !== null && !fresh) {
        const result = compute(stored, value, operator);
        setStored(result);
        setDisplay(String(result));
      } else {
        setStored(value);
      }
      setOperator(label as Op);
      setFresh(true);
      return;
    }
    if (kind === 'equals') {
      if (operator === null || stored === null) return;
      setDisplay(String(compute(stored, Number(display), operator)));
      setStored(null);
      setOperator(null);
      setFresh(true);
    }
  };

  return (
    <section className="calculator" style={{ left: pos.x, top: pos.y }} role="dialog" aria-label="Calculator">
      <header className="calculator__head" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
        <span className="row">
          <CalculatorIcon size={15} aria-hidden="true" /> Calculator
        </span>
        <button type="button" aria-label="Close calculator" onClick={close}>
          <X size={15} aria-hidden="true" />
        </button>
      </header>
      <div className="calculator__display">{display}</div>
      <div className="calculator__grid">
        {KEYS.flat().map((k, i) => (
          <button
            key={`${k.label}-${i}`}
            type="button"
            className={k.kind === 'op' || k.kind === 'equals' ? 'calculator__key calculator__key--op' : 'calculator__key'}
            style={k.label === '0' ? { gridColumn: 'span 2' } : undefined}
            onClick={() => press(k.label, k.kind)}
          >
            {k.label}
          </button>
        ))}
      </div>
    </section>
  );
}
