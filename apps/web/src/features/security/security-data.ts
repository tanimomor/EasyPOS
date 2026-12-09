import { createCollection } from '@/shared/lib/local-collection';

/** Every collection of Security & Setup lives here, so moving a screen to the API changes this file only. */

export type Branch = { id: string; branchId: string; name: string; mobile: string; address: string; logo: string };
export const branches = createCollection<Branch>('branches');
