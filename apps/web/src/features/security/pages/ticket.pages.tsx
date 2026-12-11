import { IMAGE_TYPES, TICKET_CATEGORIES } from '@easypos/shared';
import { ArrowLeft, Check, CloudUpload, Eye, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, Select, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { PageHeader } from '@/shared/ui/page-header';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { toast, toastError } from '@/shared/ui/toast';
import { uploadImage } from '../security-api';
import { tickets, type Ticket } from '../tickets-data';

const MAX_ATTACHMENTS = 5;

/** New Ticket: ask for support, with up to 5 pictures attached. */
export function TicketPage() {
  const navigate = useNavigate();
  const [category, setCategory] = useState<Ticket['category']>('Other');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (attachments.length >= MAX_ATTACHMENTS) return toastError(`Up to ${MAX_ATTACHMENTS} attachments.`);
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return toastError('Choose a JPG, PNG or WEBP picture.');
    try {
      setAttachments((a) => [...a, '']);
      const url = await uploadImage(file);
      setAttachments((a) => a.map((x, i) => (i === a.length - 1 && x === '' ? url : x)));
    } catch (err) {
      setAttachments((a) => a.filter((x) => x !== ''));
      toastError(messageOf(err));
    }
  };

  const submit = async () => {
    if (!subject.trim()) return toastError('Subject is required.');
    if (!description.trim()) return toastError('Description is required.');
    setBusy(true);
    try {
      tickets.useRows.getState().add({ category, subject: subject.trim(), description: description.trim(), attachments, status: 'Open', replied: false, ticketId: '', entry: '', createdAt: '' });
      toast('Ticket submitted.');
      navigate('/security/view-ticket');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Connect by Ticket" description="Tell us what went wrong, and attach a picture if it helps." />
      <Card>
        <div className="stack">
          <div className="grid grid--2">
            <Field label="Category">{(id) => <Select id={id} value={category} options={TICKET_CATEGORIES.map((c) => ({ value: c, label: c }))} onChange={(e) => setCategory(e.target.value as Ticket['category'])} />}</Field>
            <Field label="Subject" required>{(id) => <TextInput id={id} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>
          </div>
          <Field label="Description" required>{(id) => <textarea id={id} className="input" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
          <Field label="Attachments (optional)" hint={`Add up to ${MAX_ATTACHMENTS} pictures. Max 10 MB per file.`}>
            {(id) => (
              <div className="stack">
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  {attachments.map((url, i) => (
                    <div key={i} className="row" style={{ gap: 4 }}>
                      {url ? <img src={url} alt={`Attachment ${i + 1}`} style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 'var(--radius-tile)' }} /> : <span className="muted">Uploading…</span>}
                      <Button small variant="soft" icon={<Trash2 size={13} />} aria-label={`Remove attachment ${i + 1}`} onClick={() => setAttachments((a) => a.filter((_, x) => x !== i))} />
                    </div>
                  ))}
                </div>
                {attachments.length < MAX_ATTACHMENTS && (
                  <label className="card" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderStyle: 'dashed', cursor: 'pointer', width: 'fit-content' }}>
                    <CloudUpload size={16} aria-hidden="true" />
                    Choose files
                    <input id={id} type="file" accept={IMAGE_TYPES.join(',')} hidden onChange={(e) => void pick(e.target.files?.[0])} />
                  </label>
                )}
              </div>
            )}
          </Field>
        </div>
      </Card>
      <div className="row">
        <Button icon={<ArrowLeft size={16} />} onClick={() => navigate('/security/view-ticket')}>
          Go Back
        </Button>
        <Button variant="violet" icon={<Save size={16} />} disabled={busy} onClick={() => void submit()}>
          Submit Ticket
        </Button>
      </div>
    </>
  );
}

export function TicketListPage() {
  const [viewing, setViewing] = useState<Ticket | null>(null);
  return (
    <>
      <RecordList<Ticket>
        title="Ticket List"
        description="Track and manage all tickets"
        collection={tickets}
        addLabel="New Ticket"
        addPath="/security/new-ticket"
        edit={false}
        rowActions={(t) => <Button small icon={<Eye size={15} />} aria-label={`View ${t.ticketId}`} onClick={() => setViewing(t)} />}
        placeholder="Ticket id / subject / description"
        textOf={(t) => `${t.ticketId} ${t.subject} ${t.description}`}
        empty="No tickets found."
        columns={[
          { header: 'Ticket ID', cell: (t) => t.ticketId },
          { header: 'Category', cell: (t) => mutedCell(t.category) },
          { header: 'Subject', cell: (t) => t.subject },
          { header: 'Description', cell: (t) => mutedCell(t.description) },
          { header: 'Replied', cell: (t) => (t.replied ? <Check size={15} aria-label="Replied" /> : <X size={15} aria-label="Not replied yet" />) },
          { header: 'Status', cell: (t) => statusPill(t.status, t.status === 'Closed' ? 'red' : 'green') },
          { header: 'Media', cell: (t) => (t.attachments.length ? `${t.attachments.length}` : '—') },
        ]}
      />
      {viewing && (
        <Modal title={viewing.ticketId} onClose={() => setViewing(null)} footer={<Button onClick={() => setViewing(null)}>Close</Button>}>
          <div className="stack">
            <p>
              <strong>Category:</strong> {viewing.category}
            </p>
            <p>
              <strong>Subject:</strong> {viewing.subject}
            </p>
            <p style={{ whiteSpace: 'pre-wrap' }}>{viewing.description}</p>
            {viewing.attachments.length > 0 && (
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                {viewing.attachments.map((url, i) => (
                  <img key={url} src={url} alt={`Attachment ${i + 1}`} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-tile)' }} />
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
