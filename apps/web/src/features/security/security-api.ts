import type { BranchInfoDto, ChangePasswordDto, ProjectSettingsDto, SetLoginIdDto, SoftwareUpdateDto, SoftwareUpdateSummaryDto, UpdateBranchInfoDto, UploadedImageDto, UserDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { shrinkImage } from '@/shared/lib/image';

export const branchInfoApi = {
  get: () => http.get<BranchInfoDto>('/settings/branch-info'),
  save: (input: UpdateBranchInfoDto) => http.put<BranchInfoDto>('/settings/branch-info', input),
};

export const uploadImage = async (file: File) => (await http.upload<UploadedImageDto>('/files/images', await shrinkImage(file))).url;
export const uploadLogo = uploadImage;

export const projectSettingsApi = {
  get: () => http.get<ProjectSettingsDto>('/settings/project-settings'),
  save: (input: ProjectSettingsDto) => http.put<ProjectSettingsDto>('/settings/project-settings', input),
};

export const softwareUpdatesApi = {
  list: () => http.get<SoftwareUpdateDto[]>('/software-updates'),
  summary: () => http.get<SoftwareUpdateSummaryDto>('/software-updates/summary'),
  markRead: (id: string) => http.post<void>(`/software-updates/${id}/read`, {}),
  markAllRead: () => http.post<void>('/software-updates/read-all', {}),
};

export const accountSecurityApi = {
  changePassword: (input: ChangePasswordDto) => http.patch<void>('/auth/me/password', input),
  setLoginId: (input: SetLoginIdDto) => http.put<UserDto>('/auth/me/login-id', input),
  removeLoginId: () => http.delete<UserDto>('/auth/me/login-id'),
};
