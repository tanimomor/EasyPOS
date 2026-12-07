import { useLocation } from 'react-router-dom';
import { Card } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';
import { findLeaf } from './menu-data';

/** A screen of the sidebar that is not built yet. It says why, and where its design is. */
export function NotBuiltPage() {
  const { pathname } = useLocation();
  const leaf = findLeaf(pathname);
  const title = leaf?.label ?? 'Page not found';
  return (
    <>
      <PageHeader title={title} />
      <Card>
        {!leaf && <p>There is no screen at this address.</p>}
        {leaf?.status === 'designed' && <p>This screen has a design and is not built yet. It is the next module after Items, once the Items module is confirmed.</p>}
        {leaf?.status === 'none' && <p>There is no design picture for this screen, so it is a placeholder.</p>}
      </Card>
    </>
  );
}
