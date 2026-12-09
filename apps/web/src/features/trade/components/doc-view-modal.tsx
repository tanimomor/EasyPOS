import { Printer } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { toastError } from '@/shared/ui/toast';
import { docHtml, printDoc } from '../doc-html';
import type { Doc } from '../types';

/** A saved invoice, read only, with Print. */
export function DocViewModal({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  return (
    <Modal
      title={doc.invoiceNo}
      wide
      onClose={onClose}
      footer={
        <>
          <Button icon={<Printer size={16} />} onClick={() => printDoc(doc, toastError)}>
            Print
          </Button>
          <Button variant="dark" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="doc-view" dangerouslySetInnerHTML={{ __html: docHtml(doc) }} />
    </Modal>
  );
}
