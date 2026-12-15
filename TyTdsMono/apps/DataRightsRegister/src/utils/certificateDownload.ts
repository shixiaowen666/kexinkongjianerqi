/**
 * Info: 证书 PDF 下载 / 预览工具
 * 版本: 1.2
 * 创建人: 杨一良
 * 修改记录:
 * - 2026-08-19: 对接 POST /data-trade/certificate/download，参数 propertyTransId
 * - 2026-08-20: 抽取 blob 拉取，支持预览 objectURL
 * - 2026-08-20: 列表下载增加全屏 loading
 */
import FileSaver from 'file-saver';
import { ElLoading, ElMessage } from 'element-plus';
import { downloadCertificatePdf } from '@/api/dataProperty/certificate';
import { blobValidate } from '@/utils/ruoyi';

const hasPropertyTransId = (propertyTransId?: number | string | null) =>
  propertyTransId !== undefined && propertyTransId !== null && propertyTransId !== '';

/**
 * 按转让记录 ID 拉取证书 PDF Blob
 * @returns 成功返回 Blob，失败已提示并返回 null
 */
export const fetchCertificatePdfBlob = async (propertyTransId?: number | string | null): Promise<Blob | null> => {
  if (!hasPropertyTransId(propertyTransId)) {
    ElMessage.warning('缺少转让记录 ID，无法获取证书');
    return null;
  }

  try {
    const res = await downloadCertificatePdf({ propertyTransId: propertyTransId as number | string });
    if (!blobValidate(res)) {
      const text = await (res as Blob).text();
      const rsp = JSON.parse(text);
      ElMessage.error(rsp?.msg || '获取证书失败');
      return null;
    }
    return new Blob([res as BlobPart], { type: 'application/pdf' });
  } catch (err) {
    console.error('获取证书失败：', err);
    ElMessage.error('获取证书失败');
    return null;
  }
};

/**
 * 按转让记录 ID 下载证书 PDF 并触发浏览器保存（带全屏 loading）
 * @param propertyTransId 列表/详情返回的 propertyTransId
 * @param fileName 保存文件名，默认「登记证书.pdf」
 */
export const triggerCertificatePdfDownload = async (
  propertyTransId?: number | string | null,
  fileName = '登记证书.pdf'
) => {
  if (!hasPropertyTransId(propertyTransId)) {
    ElMessage.warning('缺少转让记录 ID，无法下载证书');
    return;
  }

  const loadingInstance = ElLoading.service({
    text: '正在下载证书，请稍候',
    background: 'rgba(0, 0, 0, 0.7)'
  });
  try {
    const blob = await fetchCertificatePdfBlob(propertyTransId);
    if (!blob) return;
    FileSaver.saveAs(blob, fileName);
  } finally {
    loadingInstance.close();
  }
};

/**
 * 按转让记录 ID 生成证书 PDF 的 objectURL（用于 FileViewer 预览）
 * 调用方需在关闭预览时 URL.revokeObjectURL
 */
export const createCertificatePdfObjectUrl = async (
  propertyTransId?: number | string | null
): Promise<string | null> => {
  const blob = await fetchCertificatePdfBlob(propertyTransId);
  if (!blob) return null;
  return URL.createObjectURL(blob);
};
