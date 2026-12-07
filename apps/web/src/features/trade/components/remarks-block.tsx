import { Check, Field } from '@/shared/ui/field';
import { toast } from '@/shared/ui/toast';
import type { ReactNode } from 'react';

interface Props {
  remarks: string;
  onRemarks: (v: string) => void;
  sendSms: boolean;
  onSendSms: (v: boolean) => void;
  placeholder?: string;
  multiline?: boolean;
  /** The small counts above, like "Order Qty: 0". */
  counts?: ReactNode;
  /** Extra check boxes after Send SMS. */
  children?: ReactNode;
}

/** Remarks and Send SMS. Sending a message is not connected: the box says so when it is ticked. */
export function RemarksBlock({ remarks, onRemarks, sendSms, onSendSms, placeholder, multiline, counts, children }: Props) {
  return (
    <div className="stack">
      {counts && <p className="remarks__counts">{counts}</p>}
      <Field label="Remarks">
        {(id) =>
          multiline ? (
            <textarea id={id} className="input textarea" rows={4} placeholder={placeholder} value={remarks} onChange={(e) => onRemarks(e.target.value)} />
          ) : (
            <input id={id} className="input" placeholder={placeholder} value={remarks} onChange={(e) => onRemarks(e.target.value)} />
          )
        }
      </Field>
      <Check
        label="Send SMS"
        checked={sendSms}
        onChange={(e) => {
          onSendSms(e.target.checked);
          if (e.target.checked) toast('SMS sending is not connected yet: nothing will be sent.');
        }}
      />
      {children}
    </div>
  );
}
