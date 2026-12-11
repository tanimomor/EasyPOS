import { Bell, Calculator, ChevronDown, ChevronsLeft, ChevronsRight, CircleHelp, Languages, LogOut, Mail, Monitor, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/auth-store';
import { ButtonLink, Button } from '@/shared/ui/button';
import { useCalculator } from '@/shared/ui/calculator-store';
import { notInDesign } from '@/shared/ui/toast';
import { AddMenu } from './add-menu';

interface TopbarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

/** A button that looks like the designs' drop-downs; what it opens is not in the designs. */
function DropdownButton({ label, icon }: { label: string; icon?: React.ReactNode }) {
  return (
    <Button variant="outline" small icon={icon} onClick={() => notInDesign(label)} aria-haspopup="menu">
      {label}
      <ChevronDown size={14} aria-hidden="true" />
    </Button>
  );
}

export function Topbar({ sidebarOpen, onToggleSidebar }: TopbarProps) {
  const navigate = useNavigate();
  const shop = useAuth((s) => s.tenant?.name) ?? 'My shop';
  const signOut = useAuth((s) => s.signOut);
  const toggleCalculator = useCalculator((s) => s.toggle);
  const [addOpen, setAddOpen] = useState(false);
  return (
    <header className="topbar">
      <button type="button" className="topbar__collapse" aria-label={sidebarOpen ? 'Close the menu' : 'Open the menu'} onClick={onToggleSidebar}>
        {sidebarOpen ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
      </button>
      <form
        className="topbar__search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          notInDesign('Search');
        }}
      >
        <Search size={16} aria-hidden="true" />
        <input type="search" placeholder="Search items..." aria-label="Search items" />
      </form>
      <div className="topbar__actions">
        <span style={{ position: 'relative' }}>
          <Button variant="soft" small icon={<Plus size={15} aria-hidden="true" />} aria-haspopup="menu" aria-expanded={addOpen} onClick={() => setAddOpen((o) => !o)}>
            Add
          </Button>
          {addOpen && <AddMenu onClose={() => setAddOpen(false)} />}
        </span>
        <ButtonLink variant="dark" small icon={<Monitor size={15} aria-hidden="true" />} to="/sales/pos">
          POS
        </ButtonLink>
        <Button variant="dark" small icon={<Calculator size={15} aria-hidden="true" />} aria-label="Calculator" onClick={toggleCalculator} />
        <ButtonLink variant="violet" small to="/reports">
          Reports
        </ButtonLink>
        <DropdownButton label="Help" icon={<CircleHelp size={15} aria-hidden="true" />} />
        <DropdownButton label={shop} />
        <DropdownButton label="A5" />
        <DropdownButton label="En" icon={<Languages size={15} aria-hidden="true" />} />
        <Button variant="outline" small icon={<Bell size={15} aria-hidden="true" />} aria-label="Notifications" onClick={() => notInDesign('Notifications')} />
        <span className="topbar__mail">
          <Button variant="outline" small icon={<Mail size={15} aria-hidden="true" />} aria-label="Messages, 0 new" onClick={() => notInDesign('Messages')} />
          <span className="topbar__badge" aria-hidden="true">
            0
          </span>
        </span>
        <Button variant="soft" small icon={<LogOut size={15} aria-hidden="true" />} aria-label="Sign out" onClick={() => void signOut().then(() => navigate('/sign-in', { replace: true }))} />
      </div>
    </header>
  );
}
