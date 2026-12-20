/**
 * 标题：         downloadPublicStaticFile.ts
 * 功能：         从 public 目录拉取静态资源并触发本地下载
 * 说明：         使用 ASCII 路径；校验 xlsx 为 PK 压缩包，避免部署环境静态资源未命中时返回 index.html 导致空白表格
 * 当前版本：     1.0
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-11
 */

/**
 * 下载 public 下静态文件。assetPath 相对站点根路径，例如 templates/xxx.xlsx
 */
export async function downloadPublicStaticFile(assetPath: string, downloadFileName: string): Promise<void> {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const url = `${normalizedBase}${assetPath.replace(/^\//, '')}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`download failed: ${res.status}`);
  }

  const blob = await res.blob();
  const header = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  const isZipArchive = header[0] === 0x50 && header[1] === 0x4b;
  if (!isZipArchive) {
    throw new Error('invalid static file content');
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = downloadFileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}