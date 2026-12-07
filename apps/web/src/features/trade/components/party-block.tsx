import { BookOpen, Info } from 'lucide-react';
import { balanceOf, ClientPicker, useClientsStore, type Client } from '@/features/clients';
import { formatFixed } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { notInDesign } from '@/shared/ui/toast';

interface Props {
  kind: 'customer' | 'supplier';
  clientId: string;
  onChange: (c: Client | null) => void;
  emptyText?: string;
  /** Customer screens also show the credit limit. */
  creditLimit?: boolean;
  quickLedgerLabel?: string;
  viewDetails?: boolean;
  /** Sales Entry also has a "Custom" button here. */
  custom?: boolean;
  /** In a narrow column (POS): the search box on its own line. */
  compact?: boolean;
}

/** "Search Supplier / Customer" with its Balance, and the ledger buttons. A supplier's balance is what we owe them. */
export function PartyBlock({ kind, clientId, onChange, emptyText, creditLimit, quickLedgerLabel, viewDetails, custom, compact }: Props) {
  const state = useClientsStore();
  const client = state.clients.find((c) => c.id === clientId);
  const raw = clientId ? balanceOf(state, clientId) : 0;
  const balance = kind === 'supplier' ? -raw : raw;

  return (
    <section className="card">
      <div className={compact ? 'card__body party party--compact' : 'card__body party'}>
        <div className="party__search">
          <ClientPicker kind={kind} value={clientId} onChange={onChange} emptyText={emptyText} />
        </div>
        <Field
          label="Balance"
          aside={
            quickLedgerLabel && (
              <Button variant="brand-outline" small icon={<BookOpen size={14} />} onClick={() => notInDesign('Quick Ledger')}>
                {quickLedgerLabel}
              </Button>
            )
          }
        >
          {(id) => (
            <div className="input-group">
              <TextInput id={id} readOnly value={formatFixed(balance || 0)} />
              {custom && (
                <Button variant="brand-outline" onClick={() => notInDesign('Custom')}>
                  Custom
                </Button>
              )}
              {viewDetails && (
                <Button variant="brand-outline" icon={<Info size={16} />} onClick={() => notInDesign('View Details')}>
                  View Details
                </Button>
              )}
            </div>
          )}
        </Field>
        {creditLimit && <Field label="Credit Limit">{(id) => <TextInput id={id} readOnly value={client ? formatFixed(client.creditLimit) : '0.00'} />}</Field>}
      </div>
    </section>
  );
}
