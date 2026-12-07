import { CalendarDays } from 'lucide-react';
import type { ReactNode } from 'react';
import { CollapseSection } from '@/shared/ui/collapse-section';
import { Field, TextInput } from '@/shared/ui/field';

interface Props {
  invoiceNo: string;
  date: string;
  defaultOpen?: boolean;
  /** A third box, like "Search Order Invoice". */
  children?: ReactNode;
}

/** The collapsible "Invoice Details" card: invoice number and date are made by the system, so they are read only. */
export function InvoiceDetails({ invoiceNo, date, defaultOpen = true, children }: Props) {
  return (
    <CollapseSection title="Invoice Details" defaultOpen={defaultOpen}>
      <div className="grid grid--3">
        <Field label="Invoice Number" required>{(id) => <TextInput id={id} readOnly value={invoiceNo} />}</Field>
        <Field label="Date" required>
          {(id) => (
            <div className="input-icon">
              <TextInput id={id} readOnly value={date} />
              <CalendarDays size={16} aria-hidden="true" />
            </div>
          )}
        </Field>
        {children}
      </div>
    </CollapseSection>
  );
}
