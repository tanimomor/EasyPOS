import { z } from 'zod';
import { idSchema } from '../common/ids';

export const SOFTWARE_UPDATE_PRIORITIES = ['Normal', 'High'] as const;
export type SoftwareUpdatePriority = (typeof SOFTWARE_UPDATE_PRIORITIES)[number];

/** One release note, the same for every shop; only whether a shop has read it differs. */
export interface SoftwareUpdateDto {
  id: string;
  number: number;
  priority: SoftwareUpdatePriority;
  title: string;
  body: string;
  read: boolean;
  publishedAt: string;
}

export interface SoftwareUpdateSummaryDto {
  total: number;
  unread: number;
  read: number;
}

export const softwareUpdateIdParams = z.object({ id: idSchema });
