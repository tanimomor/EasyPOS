import { Plus, SquarePen } from 'lucide-react';
import { formatDate } from '@/shared/lib/format';
import { isoDate } from '@/shared/lib/format';
import { usePaged } from '@/shared/lib/use-paged';
import { Button, ButtonLink } from '@/shared/ui/button';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { PageHeader } from '@/shared/ui/page-header';
import { dateCell, mutedCell } from '@/shared/ui/record-list';
import { notInDesign } from '@/shared/ui/toast';
import type { MembershipCardRowDto } from '@easypos/shared';
import { clientsApi } from '../clients-api';

export function MembershipCardListPage() {
  const list = usePaged(({ page, limit, search }) => clientsApi.listCards({ page, limit, search }));
  const today = isoDate();
  const columns: Column<MembershipCardRowDto>[] = [
    { header: '#', cell: (_c, n) => <span className="muted">{n + 1}</span> },
    { header: 'Client Name', cell: (c) => c.clientName },
    { header: 'Mobile', cell: (c) => mutedCell(c.clientMobile) },
    { header: 'Invoice No', cell: (c) => mutedCell(c.cardNo) },
    { header: 'Date', cell: (c) => dateCell(c.date) },
    { header: 'Client ID', cell: (c) => mutedCell(c.clientCode) },
    { header: 'Discount (%)', numeric: true, cell: (c) => c.discount },
    { header: 'Expiry', cell: (c) => (c.expires ? (c.expires < today ? <span className="pill pill--red">Expired {formatDate(c.expires)}</span> : mutedCell(formatDate(c.expires))) : mutedCell('Never')) },
    { header: 'Entry By', cell: (c) => mutedCell(c.entry) },
    { header: 'Actions', cell: (c) => <Button small icon={<SquarePen size={16} />} aria-label={`Edit ${c.cardNo}`} onClick={() => notInDesign('Edit card')} /> },
  ];
  return (
    <>
      <PageHeader
        title="Membership Card Registration List"
        description="Manage all membership card entries here."
        brandTitle
        actions={
          <ButtonLink variant="primary" to="/client/membership-card" icon={<Plus size={16} />}>
            Add New Card
          </ButtonLink>
        }
      />
      <DataTable
        columns={columns}
        rows={list.rows}
        rowKey={(c) => c.id}
        remote={{ page: list.page, pages: list.pages, size: list.size, search: list.search, loading: list.loading, error: list.error, onPage: list.setPage, onSize: list.setSize, onSearch: list.setSearch, onRetry: list.reload }}
      />
    </>
  );
}
