export interface OssVO {
  ossId: string | number;
  fileName: string;
  originalName: string;
  fileSuffix?: string;
  url: string;
  service?: string;
  createByName?: string;
}
