import { Plus, Printer, SquarePen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatDate } from '@/shared/lib/format';
import { usePaged } from '@/shared/lib/use-paged';
import { esc, POPUP_BLOCKED, printDocument } from '@/shared/lib/print';
import { Button, ButtonLink } from '@/shared/ui/button';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { PageHeader } from '@/shared/ui/page-header';
import { dateCell, mutedCell, statusPill } from '@/shared/ui/record-list';
import { toastError } from '@/shared/ui/toast';
import { employeesApi } from '../employee-api';
import type { Employee } from '../employee-data';

export function EmployeeListPage() {
  const navigate = useNavigate();
  const list = usePaged(({ page, limit, search }) => employeesApi.list({ page, limit, search }));
  const print = (e: Employee) => {
    const body = `<h3>${esc(e.name)}</h3><p>${esc(e.ref)}</p><p>${esc(e.designation)}</p><p>${esc(e.mobile)}</p><p>Joined: ${esc(formatDate(e.joinDate))}</p>`;
    if (!printDocument(e.ref, body)) toastError(POPUP_BLOCKED);
  };
  const columns: Column<Employee>[] = [
    { header: '#', cell: (_e, n) => <span className="muted">{n + 1}</span> },
    { header: 'Name', cell: (e) => e.name },
    { header: 'Date', cell: (e) => dateCell(e.date) },
    { header: 'EID', cell: (e) => mutedCell(e.ref) },
    { header: 'Designation', cell: (e) => mutedCell(e.designation) },
    { header: 'Mobile', cell: (e) => mutedCell(e.mobile) },
    { header: 'Status', cell: (e) => (e.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
    { header: 'Entry', cell: (e) => mutedCell(e.entry) },
    {
      header: 'Actions',
      cell: (e) => (
        <div className="table-actions">
          <Button small icon={<SquarePen size={16} />} aria-label={`Edit ${e.name}`} onClick={() => navigate(`/employee?edit=${e.id}`)} />
          <Button small icon={<Printer size={16} />} aria-label={`Print ${e.name}`} onClick={() => print(e)} />
        </div>
      ),
    },
  ];
  return (
    <>
      <PageHeader
        title="Employee List"
        description="View, manage, and track all employees in your organization."
        brandTitle
        breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employee List' }]}
        actions={
          <ButtonLink variant="primary" to="/employee" icon={<Plus size={16} />}>
            Add Employee
          </ButtonLink>
        }
      />
      <DataTable
        columns={columns}
        rows={list.rows}
        rowKey={(e) => e.id}
        remote={{ page: list.page, pages: list.pages, size: list.size, search: list.search, loading: list.loading, error: list.error, onPage: list.setPage, onSize: list.setSize, onSearch: list.setSearch, onRetry: list.reload }}
      />
    </>
  );
}
