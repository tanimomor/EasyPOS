import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { dateSchema } from '../clients/client.dto';

export const cylinderSetupSchema = z.object({
  station: z.string().trim().min(1, 'Station Name is required').max(160),
  regNo: z.string().trim().max(80).default(''),
  address: z.string().trim().max(300).default(''),
  phone1: z.string().trim().max(15).default(''),
  phone2: z.string().trim().max(15).default(''),
  phone3: z.string().trim().max(15).default(''),
  email: z.string().trim().max(160).default(''),
  prefix: z.string().trim().max(20).default('SRC-'),
  padding: z.number().int().min(1).max(12).default(8),
  pressure: z.number().int().min(0).default(4500),
  seconds: z.number().int().min(0).default(30),
  peLimit: z.number().int().min(0).max(100).default(10),
  retestMonths: z.number().int().min(1).default(24),
  testedBy: z.string().trim().max(160).default(''),
  approvedBy: z.string().trim().max(160).default(''),
  testerPrint: z.string().trim().max(300).default(''),
  approverPrint: z.string().trim().max(300).default(''),
});
export type CylinderSetupDto = z.infer<typeof cylinderSetupSchema>;

const testPlain = {
  refNo: z.string().trim().max(60),
  date: dateSchema,
  serial: z.string().trim().max(80),
  owner: z.string().trim().max(160),
  ownerPhone: z.string().trim().max(15),
  cylinderNo: z.string().trim().max(80),
  size: z.string().trim().max(40),
  vehicleNo: z.string().trim().max(80),
  pressure: z.number().int().min(0),
  seconds: z.number().int().min(0),
  peLimit: z.number().int().min(0).max(100),
  actual: z.number().int().refine((n) => n > 0, 'Actual Test Pressure is required'),
  totalExp: z.number().int().min(0).nullable(),
  permExp: z.number().int().min(0).nullable(),
  steam: z.boolean(),
  remark: z.string().trim().max(300),
  testedBy: z.string().trim().max(160),
  approvedBy: z.string().trim().max(160),
  scan: z.string().trim().max(200),
};
export const createCylinderTestSchema = z.object({
  ...testPlain,
  refNo: testPlain.refNo.default(''),
  totalExp: testPlain.totalExp.default(null),
  permExp: testPlain.permExp.default(null),
  steam: testPlain.steam.default(true),
  remark: testPlain.remark.default('RESULT IS GOOD'),
  testedBy: testPlain.testedBy.default(''),
  approvedBy: testPlain.approvedBy.default(''),
  scan: testPlain.scan.default(''),
});
export type CreateCylinderTestDto = z.infer<typeof createCylinderTestSchema>;

export interface CylinderTestDto extends CreateCylinderTestDto {
  id: string;
  /** "SRC-00000001", from the setup's prefix and padding. */
  cert: string;
  /** Total expansion less permanent expansion. Worked out, never typed. */
  elastic: number | null;
  /** Permanent expansion as a percent of total expansion. */
  percent: number | null;
  result: 'PASS' | 'FAIL';
  /** The test date plus the setup's re-test interval. */
  next: string;
  entry: string;
  createdAt: string;
}
export const cylinderTestListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type CylinderTestListQuery = z.infer<typeof cylinderTestListQuerySchema>;
export const cylinderTestIdParams = z.object({ id: idSchema });
