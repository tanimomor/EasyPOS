import type { BranchInfoDto, ChangePasswordDto, SetLoginIdDto, UpdateBranchInfoDto, UploadedImageDto, UserDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { shrinkImage } from '@/shared/lib/image';

export const branchInfoApi = {
  get: () => http.get<BranchInfoDto>('/settings/branch-info'),
  save: (input: UpdateBranchInfoDto) => http.put<BranchInfoDto>('/settings/branch-info', input),
};

export const uploadImage = async (file: File) => (await http.upload<UploadedImageDto>('/files/images', await shrinkImage(file))).url;
export const uploadLogo = uploadImage;

export const accountSecurityApi = {
  changePassword: (input: ChangePasswordDto) => http.patch<void>('/auth/me/password', input),
  setLoginId: (input: SetLoginIdDto) => http.put<UserDto>('/auth/me/login-id', input),
  removeLoginId: () => http.delete<UserDto>('/auth/me/login-id'),
};
