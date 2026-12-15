/**
 * DragFileUpload 组件类型定义
 * @date 2026-08-04
 */

/** 上传成功后回传给业务侧的文件信息 */
export interface DragFileUploadResult {
  /** 后端返回的文件名 */
  fileName: string;
  /** 文件访问地址 */
  url: string;
  /** OSS 主键，作为表单提交值 */
  ossId: string;
  [key: string]: any;
}

/** 组件内部文件项 */
export interface DragFileUploadItem {
  uid: string;
  ossId: string;
  fileName: string;
  url: string;
  size: number;
  uploading: boolean;
  percent: number;
}
