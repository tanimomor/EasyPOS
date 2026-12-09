import type { BranchInfoDto, UpdateBranchInfoDto, UploadedImageDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { shrinkImage } from '@/shared/lib/image';

export const branchInfoApi = {
  get: () => http.get<BranchInfoDto>('/settings/branch-info'),
  save: (input: UpdateBranchInfoDto) => http.put<BranchInfoDto>('/settings/branch-info', input),
};

export const uploadLogo = async (file: File) => (await http.upload<UploadedImageDto>('/files/images', await shrinkImage(file))).url;
