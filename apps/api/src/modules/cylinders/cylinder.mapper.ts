import type { CylinderTestDto } from '@easypos/shared';
import type { CylinderTestRow } from './cylinder.repository';

export const toCylinderTestDto = (row: CylinderTestRow): CylinderTestDto => ({
  id: row.id,
  cert: row.cert,
  refNo: row.refNo,
  date: row.date,
  serial: row.serial,
  owner: row.owner,
  ownerPhone: row.ownerPhone,
  cylinderNo: row.cylinderNo,
  size: row.size,
  vehicleNo: row.vehicleNo,
  pressure: row.pressure,
  seconds: row.seconds,
  peLimit: row.peLimit,
  actual: row.actual,
  totalExp: row.totalExp,
  permExp: row.permExp,
  elastic: row.elastic,
  // Stored with one decimal place scaled by 10.
  percent: row.percent === null ? null : row.percent / 10,
  result: row.result,
  next: row.next,
  steam: row.steam,
  remark: row.remark,
  testedBy: row.testedBy,
  approvedBy: row.approvedBy,
  scan: row.scan,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
