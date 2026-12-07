import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { useToasts } from '@/shared/ui/toast';

afterEach(() => {
  cleanup();
  // A toast from one test must not be on the screen in the next.
  useToasts.setState({ toasts: [] });
});
