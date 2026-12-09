import { isoDate, formatDate, formatFixed } from '@/shared/lib/format';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { mutedCell, printLines, RecordList, statusPill } from '@/shared/ui/record-list';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { ASSET_CATEGORIES, BANK_PAY_MODES, assetDisposals, assetMaintenance, assets, bookValue, type Asset, type AssetDisposal, type AssetMaintenance } from '../bank-data';

const n = (v: unknown) => Number(v) || 0;
const inside = (d: string, r: { from: string; to: string }) => (!r.from || d >= r.from) && (!r.to || d <= r.to);

export function AssetEntryPage() {
  const rows = assets.useRows((s) => s.rows);
  const categories = [...new Set([...ASSET_CATEGORIES, ...rows.map((a) => a.category).filter(Boolean)])];
  const locations = [...new Set(rows.map((a) => a.location).filter(Boolean))];
  return (
    <RecordForm<Asset>
      title="Asset Entry"
      description="Add Asset Purchase Details"
      collection={assets}
      refKey="code"
      noun="Asset"
      listPath="/bank/assets/list"
      blank={() => ({ code: `AST-${String(assets.all().length + 1).padStart(4, '0')}`, name: '', category: '', qty: 1, brand: '', serial: '', purchaseDate: isoDate(), responsible: '', location: '', payMode: 'Cash', cost: '', depreciation: '', salvage: '', remarks: '', photo: '', document: '', status: 'Active', invoice: `ASP-${isoDate().slice(0, 7).replace('-', '')}.${assets.all().length + 1}.1`, entry: 'Demo' })}
      validate={(d) => (n(d.cost) > 0 ? null : 'Cost must be more than zero.')}
      sections={(d: Draft) => [
        {
          cols: 3,
          fields: [
            { key: 'name', label: 'Asset Name', required: true, placeholder: 'e.g. Office Table, Dell Laptop' },
            { key: 'category', label: 'Category', kind: 'select', options: categories, placeholder: '— Select or type new —' },
            { key: 'qty', label: 'Qty', kind: 'number' },
            { key: 'brand', label: 'Brand / Model' },
            { key: 'serial', label: 'Serial No' },
            { key: 'purchaseDate', label: 'Purchase Date', kind: 'date' },
            { key: 'location', label: 'Location', placeholder: '— Select or type new —', hint: locations.length ? `Used: ${locations.join(', ')}` : undefined },
            { key: 'responsible', label: 'Responsible' },
          ],
        },
        {
          cols: 3,
          fields: [
            { key: 'payMode', label: 'Pay Mode', kind: 'select', options: BANK_PAY_MODES },
            { key: 'cost', label: 'Cost', kind: 'number', required: true },
            { key: 'depreciation', label: 'Depreciation % (per year)', kind: 'number', placeholder: '0 = no depreciation', hint: n(d.depreciation) > 0 ? `Book value today: ${formatFixed(bookValue(d as never, isoDate()))}` : 'No depreciation' },
            { key: 'salvage', label: 'Salvage Value', kind: 'number' },
            { key: 'remarks', label: 'Remarks' },
          ],
        },
        { cols: 2, fields: [{ key: 'photo', label: 'Photo', kind: 'file', noPrint: true }, { key: 'document', label: 'Invoice / Document (image or PDF)', kind: 'file', noPrint: true }] },
      ]}
    />
  );
}

export function AssetListPage() {
  const today = isoDate();
  const rows = assets.useRows((s) => s.rows);
  const active = rows.filter((a) => a.status === 'Active');
  return (
    <RecordList<Asset>
      title="Asset List"
      description="Manage your Assets"
      collection={assets}
      addLabel="New Asset Entry"
      addPath="/bank/assets/add"
      dateOf={(a) => a.purchaseDate}
      textOf={(a) => `${a.code} ${a.name} ${a.category} ${a.location} ${a.responsible} ${a.invoice}`}
      printRow={(a) => printLines(a.code, [['Name', a.name], ['Category', a.category], ['Location', a.location], ['Cost', formatFixed(n(a.cost))], ['Book value', formatFixed(bookValue(a, today))]])}
      above={<p className="muted">Active assets: <b>{active.length}</b> | Cost: <b>{formatFixed(active.reduce((x, a) => x + n(a.cost), 0))}</b> | Book Value: <b>{formatFixed(active.reduce((x, a) => x + bookValue(a, today), 0))}</b></p>}
      columns={[
        { header: 'Asset Code', cell: (a) => mutedCell(a.code) },
        { header: 'Asset Name', cell: (a) => a.name, text: (a) => a.name },
        { header: 'Category', cell: (a) => mutedCell(a.category) },
        { header: 'Location', cell: (a) => mutedCell(a.location) },
        { header: 'Responsible', cell: (a) => mutedCell(a.responsible) },
        { header: 'Purchase Date', cell: (a) => mutedCell(formatDate(a.purchaseDate)) },
        { header: 'Cost', numeric: true, cell: (a) => formatFixed(n(a.cost)) },
        { header: 'Book Value', numeric: true, cell: (a) => formatFixed(a.status === 'Active' ? bookValue(a, today) : 0) },
        { header: 'Status', cell: (a) => statusPill(a.status, a.status === 'Active' ? 'green' : 'neutral') },
        { header: 'Invoice No', cell: (a) => mutedCell(a.invoice) },
        { header: 'Entry', cell: (a) => mutedCell(a.entry) },
      ]}
    />
  );
}

export function AssetMaintenancePage() {
  const list = assets.useRows((s) => s.rows).filter((a) => a.status === 'Active');
  return (
    <RecordForm<AssetMaintenance>
      title="Asset Maintenance"
      description="Add Asset Repair / Maintenance Cost"
      collection={assetMaintenance}
      refPrefix="AM"
      refKey="invoice"
      noun="Maintenance"
      listPath="/bank/assets/maintenance-list"
      blank={(invoice) => ({ invoice, date: isoDate(), assetId: '', assetCode: '', assetName: '', vendor: '', work: '', payMode: 'Cash', amount: '', remarks: '', entry: 'Demo' })}
      derive={(d) => {
        const a = list.find((x) => x.id === d.assetId);
        return { ...d, assetCode: a?.code ?? '', assetName: a?.name ?? '' };
      }}
      validate={(d) => (n(d.amount) > 0 ? null : 'Amount must be more than zero.')}
      sections={[
        { cols: 2, fields: [{ key: 'assetId', label: 'Asset', kind: 'select', required: true, options: list.map((a) => ({ value: a.id, label: `${a.code} - ${a.name}` })) }, { key: 'vendor', label: 'Vendor / Mechanic' }] },
        { cols: 1, fields: [{ key: 'work', label: 'Work / Description', required: true, placeholder: 'e.g. AC servicing, laptop screen change' }] },
        { cols: 3, fields: [{ key: 'payMode', label: 'Pay Mode', kind: 'select', options: BANK_PAY_MODES }, { key: 'amount', label: 'Amount', kind: 'number', required: true }, { key: 'remarks', label: 'Remarks' }] },
      ]}
    />
  );
}

export function AssetMaintenanceListPage() {
  const rows = assetMaintenance.useRows((s) => s.rows);
  return (
    <RecordList<AssetMaintenance>
      title="Asset Maintenance List"
      description="Manage your Asset Maintenance List"
      collection={assetMaintenance}
      addLabel="New Maintenance Entry"
      addPath="/bank/assets/maintenance"
      remove
      dateOf={(m) => m.date}
      textOf={(m) => `${m.assetCode} ${m.assetName} ${m.work} ${m.vendor} ${m.invoice}`}
      above={<p className="muted">Vouchers: <b>{rows.length}</b> | Total: <b>{formatFixed(rows.reduce((x, m) => x + n(m.amount), 0))}</b></p>}
      columns={[
        { header: 'Date', cell: (m) => mutedCell(formatDate(m.date)) },
        { header: 'Asset Code', cell: (m) => mutedCell(m.assetCode) },
        { header: 'Asset Name', cell: (m) => m.assetName, text: (m) => m.assetName },
        { header: 'Work / Description', cell: (m) => mutedCell(m.work) },
        { header: 'Vendor', cell: (m) => mutedCell(m.vendor) },
        { header: 'Pay Mode', cell: (m) => mutedCell(m.payMode) },
        { header: 'Amount', numeric: true, cell: (m) => formatFixed(n(m.amount)) },
        { header: 'Invoice No', cell: (m) => mutedCell(m.invoice) },
        { header: 'Entry', cell: (m) => mutedCell(m.entry) },
      ]}
    />
  );
}

const DISPOSAL_TYPES = ['Sold', 'Scrapped', 'Written Off'];

export function AssetDisposalPage() {
  const list = assets.useRows((s) => s.rows).filter((a) => a.status === 'Active');
  const today = isoDate();
  return (
    <RecordForm<AssetDisposal>
      title="Asset Sale / Dispose"
      description="Sell, scrap or write off an asset"
      collection={assetDisposals}
      refPrefix="AD"
      refKey="invoice"
      noun="Disposal"
      listPath="/bank/assets/disposal-list"
      blank={(invoice) => ({ invoice, date: today, assetId: '', assetCode: '', assetName: '', type: 'Sold', buyer: '', receiveMode: 'Cash', bookValue: 0, amount: '', gain: 0, remarks: '', entry: 'Demo' })}
      derive={(d) => {
        const a = list.find((x) => x.id === d.assetId);
        const book = a ? bookValue(a, String(d.date)) : 0;
        return { ...d, assetCode: a?.code ?? '', assetName: a?.name ?? '', bookValue: book, gain: Math.round((n(d.amount) - book) * 100) / 100 };
      }}
      validate={(d) => (d.type !== 'Sold' || n(d.amount) > 0 ? null : 'Sale Amount must be more than zero.')}
      onSaved={(row) => assets.useRows.getState().update(row.assetId, { status: row.type })}
      sections={(d) => [
        { cols: 3, fields: [{ key: 'assetId', label: 'Asset', kind: 'select', required: true, options: list.map((a) => ({ value: a.id, label: `${a.code} - ${a.name}` })), hint: d.assetId ? `Book value: ${formatFixed(n(d.bookValue))}` : undefined }, { key: 'type', label: 'Type', kind: 'select', options: DISPOSAL_TYPES }, { key: 'buyer', label: 'Buyer' }] },
        { cols: 3, fields: [{ key: 'receiveMode', label: 'Receive Mode', kind: 'select', options: BANK_PAY_MODES }, { key: 'amount', label: 'Sale Amount', kind: 'number', required: true, hint: d.assetId && d.amount !== '' ? `${n(d.gain) >= 0 ? 'Gain' : 'Loss'}: ${formatFixed(Math.abs(n(d.gain)))}` : undefined }, { key: 'remarks', label: 'Remarks' }] },
      ]}
    />
  );
}

export function AssetDisposalListPage() {
  const rows = assetDisposals.useRows((s) => s.rows);
  return (
    <RecordList<AssetDisposal>
      title="Asset Sale / Dispose List"
      description="Manage your Asset Sale / Dispose List"
      collection={assetDisposals}
      addLabel="New Sale / Dispose Entry"
      addPath="/bank/assets/disposal"
      edit={false}
      dateOf={(m) => m.date}
      textOf={(m) => `${m.assetCode} ${m.assetName} ${m.buyer} ${m.invoice}`}
      above={<p className="muted">Vouchers: <b>{rows.length}</b> | Sale Amount: <b>{formatFixed(rows.reduce((x, m) => x + n(m.amount), 0))}</b> | Gain / Loss: <b>{formatFixed(rows.reduce((x, m) => x + m.gain, 0))}</b></p>}
      columns={[
        { header: 'Date', cell: (m) => mutedCell(formatDate(m.date)) },
        { header: 'Asset Code', cell: (m) => mutedCell(m.assetCode) },
        { header: 'Asset Name', cell: (m) => m.assetName, text: (m) => m.assetName },
        { header: 'Type', cell: (m) => mutedCell(m.type) },
        { header: 'Buyer', cell: (m) => mutedCell(m.buyer) },
        { header: 'Receive Mode', cell: (m) => mutedCell(m.receiveMode) },
        { header: 'Book Value', numeric: true, cell: (m) => formatFixed(m.bookValue) },
        { header: 'Sale Amount', numeric: true, cell: (m) => formatFixed(n(m.amount)) },
        { header: 'Gain / Loss', numeric: true, cell: (m) => formatFixed(m.gain) },
        { header: 'Invoice No', cell: (m) => mutedCell(m.invoice) },
        { header: 'Entry', cell: (m) => mutedCell(m.entry) },
      ]}
    />
  );
}

const ASSET_COLS = ['Code', 'Name', 'Category', 'Location', 'Responsible', 'Cost', 'Book Value', 'Status'];
const asRow = (a: Asset, on: string) => [a.code, a.name, a.category, a.location, a.responsible, n(a.cost), bookValue(a, on), a.status];
const ASSET_REPORTS: ReportDef[] = [
  { id: 'register', label: 'Asset Register (as on To Date)', run: (r) => ({ columns: ASSET_COLS, rows: assets.all().filter((a) => !r.extra || a.category === r.extra).filter((a) => !r.to || a.purchaseDate <= r.to).map((a) => asRow(a, r.to || isoDate())) }) },
  {
    id: 'category',
    label: 'Category Wise Asset Summary',
    run: (r) => {
      const xs = assets.all().filter((a) => !r.to || a.purchaseDate <= r.to);
      return { columns: ['Category', 'Assets', 'Cost', 'Book Value'], rows: [...new Set(xs.map((a) => a.category))].map((c) => [c || '—', xs.filter((a) => a.category === c).length, xs.filter((a) => a.category === c).reduce((x, a) => x + n(a.cost), 0), xs.filter((a) => a.category === c).reduce((x, a) => x + bookValue(a, r.to || isoDate()), 0)]) };
    },
  },
  { id: 'location', label: 'Location / Responsible Wise Assets', run: (r) => ({ columns: ['Location', 'Responsible', 'Code', 'Name', 'Book Value'], rows: assets.all().filter((a) => !r.extra || a.category === r.extra).map((a) => [a.location, a.responsible, a.code, a.name, bookValue(a, r.to || isoDate())]).sort((x, y) => String(x[0]).localeCompare(String(y[0]))) }) },
  { id: 'purchase', label: 'Asset Purchase Report', run: (r) => ({ columns: ['Date', ...ASSET_COLS.slice(0, 2), 'Qty', 'Cost', 'Invoice'], rows: assets.all().filter((a) => inside(a.purchaseDate, r) && (!r.extra || a.category === r.extra)).map((a) => [a.purchaseDate, a.code, a.name, n(a.qty), n(a.cost), a.invoice]) }) },
  { id: 'maintenance', label: 'Asset Maintenance Report', run: (r) => ({ columns: ['Date', 'Asset', 'Work', 'Vendor', 'Amount'], rows: assetMaintenance.all().filter((m) => inside(m.date, r)).map((m) => [m.date, m.assetName, m.work, m.vendor, n(m.amount)]) }) },
  { id: 'disposal', label: 'Asset Sale / Dispose Report', run: (r) => ({ columns: ['Date', 'Asset', 'Type', 'Buyer', 'Book Value', 'Sale Amount', 'Gain / Loss'], rows: assetDisposals.all().filter((m) => inside(m.date, r)).map((m) => [m.date, m.assetName, m.type, m.buyer, m.bookValue, n(m.amount), m.gain]) }) },
  { id: 'depreciation', label: 'Depreciation Report', run: (r) => ({ columns: ['Code', 'Name', 'Rate %/yr', 'Cost', 'Depreciation', 'Book Value'], rows: assets.all().filter((a) => n(a.depreciation) > 0).map((a) => [a.code, a.name, n(a.depreciation), n(a.cost), Math.round((n(a.cost) - bookValue(a, r.to || isoDate())) * 100) / 100, bookValue(a, r.to || isoDate())]) }) },
  { id: 'history', label: 'Asset History (one asset)', run: (r) => ({ columns: ['Date', 'What', 'Detail', 'Amount'], rows: [...assets.all().filter((a) => !r.extra || a.category === r.extra).map((a) => [a.purchaseDate, 'Purchased', a.name, n(a.cost)]), ...assetMaintenance.all().map((m) => [m.date, 'Maintenance', `${m.assetName}: ${m.work}`, n(m.amount)]), ...assetDisposals.all().map((m) => [m.date, m.type, m.assetName, n(m.amount)])].sort((x, y) => String(x[0]).localeCompare(String(y[0]))) }) },
];
export const AssetReportPage = () => <ReportPicker title="Asset Report" description="Explore multiple Asset reports from here." reports={ASSET_REPORTS} backPath="/bank" dateFilter defaultFrom="today" filter={{ label: 'Category', placeholder: 'Select (all categories)', options: ASSET_CATEGORIES }} />;
