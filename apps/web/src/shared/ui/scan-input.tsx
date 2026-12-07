import { Camera, Cpu, Search } from 'lucide-react';
import { notInDesign } from './toast';
import { Button } from './button';

interface ScanInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  label: string;
}

/** A box for a barcode scanner (it types the code and presses Enter), plus a chip and a camera button. */
export function ScanInput({ id, value, onChange, onSubmit, placeholder = 'Scan here', label }: ScanInputProps) {
  return (
    <div className="input-group">
      <input
        id={id}
        className="input"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSubmit?.(value)}
      />
      <Button variant="outline" icon={<Cpu size={18} />} aria-label="Scanner device" onClick={() => notInDesign('Scanner device')} />
      <Button variant="primary" icon={<Camera size={18} />} aria-label="Scan with the camera" onClick={() => notInDesign('Camera scan')} />
    </div>
  );
}

interface SearchBoxProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
  label: string;
}

/** A box with a search button at its right end. */
export function SearchBox({ id, value, onChange, onSearch, placeholder = 'Search here', label }: SearchBoxProps) {
  return (
    <div className="input-group">
      <input
        id={id}
        className="input"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        // What is in the box is selected, so typing starts a new search.
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => e.key === 'Enter' && onSearch?.(value)}
      />
      <Button variant="outline" icon={<Search size={18} />} aria-label={`Search ${label}`} onClick={() => onSearch?.(value)} />
    </div>
  );
}
