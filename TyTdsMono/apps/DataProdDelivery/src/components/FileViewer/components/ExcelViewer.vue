<!--
  标题：         ExcelViewer.vue
  功能：         Excel 文件在线预览
  说明：
    - .xlsx（OOXML）：LuckyExcel + Luckysheet
    - .xls（BIFF/OLE）：先用 SheetJS 转成 xlsx，再交给 LuckyExcel
    - 伪装成 xls 的 HTML 表格：SheetJS 解析后同样走 Luckysheet
  迁移注意：     需同步 public/luckysheet、public/luckyexcel 静态资源
  当前版本：     1.1
  创建信息：     Created by anran on 2026-07-24
  修改记录：
    - 2026-07-27：支持老版 .xls（SheetJS 转 xlsx 后预览）
-->
<template>
  <div v-loading="loading" class="excel-viewer">
    <div v-if="error" class="excel-viewer__empty">
      <p>{{ error }}</p>
      <el-button v-if="fileUrl" type="primary" @click="openInNewTab">新窗口打开</el-button>
    </div>
    <div v-else :id="containerId" ref="containerRef" class="excel-viewer__container"></div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import * as XLSX from 'xlsx';
import { fetchFileBufferByUrl, fetchFilePreviewBuffer } from '@/api/FilePreview';

defineOptions({
  name: 'ExcelViewer'
});

const props = defineProps<{
  fileUrl?: string;
  ossId?: string | number;
  ext?: 'xls' | 'xlsx';
}>();

type ExcelKind = 'ooxml' | 'ole' | 'html' | 'unknown';

type LuckyWindow = Window & {
  LuckyExcel?: {
    transformExcelToLucky: (
      file: File,
      callback: (exportJson: any, luckysheetfile: any) => void,
      error?: (err: Error) => void
    ) => void;
  };
  luckysheet?: {
    create: (options: Record<string, any>) => void;
    destroy: () => void;
  };
};

const windowRef = window as LuckyWindow;

const LUCKYSHEET_ASSET_STYLES = [
  '/luckysheet/dist2/plugins/css/pluginsCss.css',
  '/luckysheet/dist2/plugins/plugins.css',
  '/luckysheet/dist2/css/luckysheet.css',
  '/luckysheet/dist2/assets/iconfont/iconfont.css'
];
const LUCKYSHEET_ASSET_SCRIPTS = ['/luckysheet/dist2/plugins/js/plugin.js', '/luckysheet/dist2/luckysheet.umd.js', '/luckyexcel/luckyexcel.js'];

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const loading = ref(false);
const error = ref('');
const containerRef = ref<HTMLElement | null>(null);
let loadToken = 0;
const containerId = `excel-viewer-${Math.random().toString(36).slice(2, 10)}`;
const lastLoadedSourceKey = ref('');

const getAssetMarker = (url: string) => `data-excel-viewer-asset="${url}"`;

const ensureStyleLoaded = (url: string) => {
  if (document.head.querySelector(`link[${getAssetMarker(url)}]`)) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  link.setAttribute('data-excel-viewer-asset', url);
  document.head.appendChild(link);
};

const ensureScriptLoaded = (url: string) =>
  new Promise<void>((resolve, reject) => {
    const existing = document.head.querySelector(`script[${getAssetMarker(url)}]`) as HTMLScriptElement | null;
    if (existing) {
      if (existing.getAttribute('data-loaded') === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`脚本加载失败：${url}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = url;
    script.async = false;
    script.setAttribute('data-excel-viewer-asset', url);
    script.addEventListener(
      'load',
      () => {
        script.setAttribute('data-loaded', 'true');
        resolve();
      },
      { once: true }
    );
    script.addEventListener('error', () => reject(new Error(`脚本加载失败：${url}`)), { once: true });
    document.head.appendChild(script);
  });

const ensureLuckysheetAssets = async () => {
  LUCKYSHEET_ASSET_STYLES.forEach(ensureStyleLoaded);
  for (const scriptUrl of LUCKYSHEET_ASSET_SCRIPTS) {
    await ensureScriptLoaded(scriptUrl);
  }
  if (!windowRef.LuckyExcel || !windowRef.luckysheet) {
    throw new Error('Luckysheet 资源未正确加载');
  }
};

const cleanupContainer = () => {
  try {
    windowRef.luckysheet?.destroy?.();
  } catch (err) {
    console.warn('销毁 luckysheet 失败：', err);
  }
  if (containerRef.value) {
    containerRef.value.innerHTML = '';
  }
};

const openInNewTab = () => {
  if (props.fileUrl) {
    window.open(props.fileUrl, '_blank', 'noopener,noreferrer');
  }
};

const readHeadText = (buffer: ArrayBuffer, maxLen = 512) => {
  const bytes = new Uint8Array(buffer.slice(0, maxLen));
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le', { fatal: false }).decode(bytes.slice(2));
  }
  let offset = 0;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    offset = 3;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(offset));
};

/** 识别真实 Excel 格式（不盲信扩展名） */
const sniffExcelKind = (buffer: ArrayBuffer): ExcelKind => {
  if (!buffer || buffer.byteLength < 4) {
    return 'unknown';
  }
  const bytes = new Uint8Array(buffer.slice(0, 8));
  // OOXML xlsx：PK
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    return 'ooxml';
  }
  // OLE / BIFF xls：D0 CF 11 E0
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return 'ole';
  }
  const head = readHeadText(buffer).trimStart().toLowerCase();
  if (
    head.startsWith('<!doctype html') ||
    head.startsWith('<html') ||
    head.startsWith('<table') ||
    head.includes('<table') ||
    head.includes('xmlns:x="urn:schemas-microsoft-com:office:excel"')
  ) {
    return 'html';
  }
  return 'unknown';
};

/** SheetJS 把任意可读工作簿写成 xlsx File，供 LuckyExcel 使用 */
const workbookToXlsxFile = (workbook: XLSX.WorkBook, fileName = 'preview.xlsx') => {
  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayLike<number>;
  return new File([new Uint8Array(out)], fileName, { type: XLSX_MIME });
};

const convertBufferToXlsxFile = (buffer: ArrayBuffer, kind: ExcelKind) => {
  if (kind === 'ooxml') {
    return new File([buffer], 'preview.xlsx', { type: XLSX_MIME });
  }

  // ole(xls) / html / unknown：尽量用 SheetJS 读入再导出 xlsx
  let workbook: XLSX.WorkBook;
  try {
    if (kind === 'html') {
      const html = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
      workbook = XLSX.read(html, { type: 'string' });
    } else {
      workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    }
  } catch (err: any) {
    throw new Error(err?.message || '无法解析 Excel 文件，请确认是有效的 xls/xlsx');
  }

  if (!workbook.SheetNames?.length) {
    throw new Error('Excel 文件中没有可预览的工作表');
  }
  return workbookToXlsxFile(workbook);
};

const loadPreviewBuffer = async (): Promise<ArrayBuffer> => {
  let buffer: ArrayBuffer | null = null;

  if (props.ossId !== '' && props.ossId != null) {
    try {
      buffer = await fetchFilePreviewBuffer({ ossId: props.ossId });
      if (sniffExcelKind(buffer) !== 'unknown') {
        return buffer;
      }
    } catch (err) {
      console.warn('按 ossId 下载 Excel 失败，尝试 fileUrl：', err);
    }
  }

  if (props.fileUrl) {
    try {
      return await fetchFileBufferByUrl(props.fileUrl);
    } catch (err) {
      console.warn('按 fileUrl 下载 Excel 失败：', err);
      if (buffer) return buffer;
      throw err;
    }
  }

  if (buffer) return buffer;
  throw new Error('暂无可预览的表格文件');
};

const buildExcelFile = async () => {
  const buffer = await loadPreviewBuffer();
  const kind = sniffExcelKind(buffer);

  // 扩展名是 xlsx 但内容不是 zip
  if (props.ext === 'xlsx' && kind === 'ole') {
    // 实际是老 xls，继续转换
  } else if (props.ext === 'xlsx' && kind === 'unknown') {
    const magic = [...new Uint8Array(buffer.slice(0, 8))].map((b) => b.toString(16).padStart(2, '0')).join(' ');
    throw new Error(`文件不是有效的 .xlsx 格式（文件头: ${magic}）`);
  }

  return convertBufferToXlsxFile(buffer, kind === 'unknown' && props.ext === 'xls' ? 'ole' : kind);
};

const normalizeLuckysheetSheet = (sheet: any, index: number) => ({
  name: sheet.name || `Sheet${index + 1}`,
  color: sheet.color || '',
  index: sheet.index ?? index,
  status: sheet.status ?? (index === 0 ? 1 : 0),
  order: sheet.order ?? index,
  hide: sheet.hide ?? 0,
  row: sheet.row ?? 100,
  column: sheet.column ?? 50,
  defaultRowHeight: sheet.defaultRowHeight ?? 19,
  defaultColWidth: sheet.defaultColWidth ?? 73,
  celldata: sheet.celldata || [],
  config: {
    merge: sheet.config?.merge || {},
    rowlen: sheet.config?.rowlen || {},
    columnlen: sheet.config?.columnlen || {},
    rowhidden: sheet.config?.rowhidden || {},
    colhidden: sheet.config?.colhidden || {},
    borderInfo: sheet.config?.borderInfo || {},
    authority: sheet.config?.authority || {}
  },
  scrollLeft: sheet.scrollLeft ?? 0,
  scrollTop: sheet.scrollTop ?? 0,
  luckysheet_select_save: sheet.luckysheet_select_save || [],
  calcChain: sheet.calcChain || [],
  isPivotTable: sheet.isPivotTable ?? false,
  pivotTable: sheet.pivotTable || {},
  filter_select: sheet.filter_select || {},
  filter: sheet.filter || null,
  luckysheet_alternateformat_save: sheet.luckysheet_alternateformat_save || [],
  luckysheet_alternateformat_save_modelCustom: sheet.luckysheet_alternateformat_save_modelCustom || [],
  luckysheet_conditionformat_save: sheet.luckysheet_conditionformat_save || {},
  frozen: sheet.frozen || {},
  chart: sheet.chart || [],
  zoomRatio: sheet.zoomRatio ?? 1,
  image: sheet.image || [],
  showGridLines: sheet.showGridLines ?? 1,
  dataVerification: sheet.dataVerification || []
});

const renderLuckysheet = async (sheets: any[]) => {
  cleanupContainer();
  await nextTick();
  const container = containerRef.value;
  if (!container) {
    throw new Error('预览容器未就绪');
  }

  windowRef.luckysheet?.create({
    container: containerId,
    showinfobar: false,
    lang: 'zh',
    data: sheets.map(normalizeLuckysheetSheet),
    allowEdit: false,
    showtoolbar: false,
    sheetFormulaBar: false,
    showsheetbar: true,
    showstatisticBar: false,
    enableAddRow: false,
    enableAddBackTop: false,
    userInfo: false
  });

  setTimeout(() => {
    document.getElementById('luckysheet-icon-print')?.remove();
    document.getElementById('luckysheet-exportXlsx-btn-title')?.remove();
  }, 80);
};

const transformWithLuckyExcel = (excelFile: File) =>
  new Promise<any>((resolve, reject) => {
    if (!windowRef.LuckyExcel?.transformExcelToLucky) {
      reject(new Error('LuckyExcel 未加载'));
      return;
    }
    windowRef.LuckyExcel.transformExcelToLucky(
      excelFile,
      (result: any) => {
        if (!result?.sheets?.length) {
          reject(new Error('无法读取 excel 文件内容'));
          return;
        }
        resolve(result);
      },
      (err: Error) => {
        reject(err || new Error('Excel 解析失败，请确认文件格式'));
      }
    );
  });

const loadPreview = async () => {
  const sourceKey = `${props.ossId ?? ''}|${props.fileUrl ?? ''}|${props.ext ?? ''}`;
  if (loading.value || (sourceKey && sourceKey === lastLoadedSourceKey.value)) {
    return;
  }

  const currentToken = ++loadToken;
  lastLoadedSourceKey.value = sourceKey;
  error.value = '';
  cleanupContainer();

  const hasSource = !!(props.fileUrl || (props.ossId !== '' && props.ossId != null));
  if (!hasSource) {
    error.value = '暂无可预览的表格文件';
    return;
  }

  loading.value = true;
  try {
    await ensureLuckysheetAssets();
    const excelFile = await buildExcelFile();
    if (currentToken !== loadToken) {
      return;
    }

    const exportJson = await transformWithLuckyExcel(excelFile);
    if (currentToken !== loadToken) {
      return;
    }
    await renderLuckysheet(exportJson.sheets);
  } catch (err: any) {
    if (currentToken !== loadToken) {
      return;
    }
    lastLoadedSourceKey.value = '';
    console.error('Excel 预览失败：', err);
    const raw = err?.message || '';
    if (/valid xlsx|only support|not.*xlsx/i.test(raw)) {
      error.value = '当前文件无法按 Excel 解析（若为老版 .xls 已尝试自动转换），请下载后查看';
    } else {
      error.value = raw || 'Excel 预览失败，请下载后查看';
    }
  } finally {
    if (currentToken === loadToken) {
      loading.value = false;
    }
  }
};

watch(
  () => [props.fileUrl, props.ossId, props.ext] as const,
  () => {
    loadPreview();
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  loadToken += 1;
  cleanupContainer();
});
</script>

<style scoped lang="scss">
.excel-viewer {
  width: 100%;
  height: 100%;
  min-height: 480px;
  background: #fff;
  overflow: hidden;
}

.excel-viewer__empty {
  padding: 60px 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;

  p {
    margin: 0 0 16px;
  }
}

.excel-viewer__container {
  width: 100%;
  height: 100%;
  min-height: 480px;
}
</style>
