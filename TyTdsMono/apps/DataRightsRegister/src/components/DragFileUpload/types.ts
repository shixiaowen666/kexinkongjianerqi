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

/** 自定义上传请求参数（业务 OSS 等非标准接口走此通道） */
export interface DragFileUploadRequestOptions {
  file: File;
  /** 进度回调，取值 0-100 */
  onProgress: (percent: number) => void;
}

/** 自定义上传函数：成功时返回与标准 OSS 对齐的文件信息 */
export type DragFileUploadHttpRequest = (options: DragFileUploadRequestOptions) => Promise<DragFileUploadResult>;
