/**
 * 通用文件下载处理
 */

const MIME_TYPES: Record<string, string> = {
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.csv': 'text/csv',
  '.zip': 'application/zip',
  '.dwg': 'application/dwg'
}

/**
 * 将 Blob 数据触发浏览器下载
 * @param blob 文件流数据
 * @param filename 下载文件名
 * @param mimeType 文件类型（可选，默认根据文件名推断）
 */
export function downloadFile(
  blob: BlobPart,
  filename: string = 'download.xlsx',
  mimeType?: string
): void {
  if (!blob) {
    console.error('下载失败：blob 数据为空')
    return
  }

  const ext = '.' + (filename.split('.').pop()?.toLowerCase() ?? '')
  const type = mimeType || MIME_TYPES[ext] || 'application/octet-stream'

  const fileBlob = new Blob([blob], { type })
  const url = URL.createObjectURL(fileBlob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'

  document.body.appendChild(link)
  link.click()

  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
