<!--
  标题：      模板管理
  功能：      业务模板文件管理（预览、替换、下载、启停）
  说明：      固定四条模板卡片（1-数据产品交付方式说明模板 2-使用方认证指南模板
              3-提供方认证指南模板 4-服务商认证指南模板）；查询对接 GET /dataTradeWebsite/templates，
              返回的记录按 configFileType 合并进卡片；
              上传先走 /resource/oss/upload 拿 ossId，再调 POST /dataTradeWebsite/templates/save；
              启停对接 POST /dataTradeWebsite/templates/changeStatus
  当前版本：  1.4
  创建信息：  Created by CodeBuddy on 2026-09-20
  修改记录：  CodeBuddy - 2026-09-20：按新视觉稿调整区块标题条样式与文案
              CodeBuddy - 2026-09-21：对接业务模板文件查询/保存/启停接口
              CodeBuddy - 2026-09-23：新增提供方/服务商认证指南模板，身份认证模板更名为使用方认证指南模板
              CodeBuddy - 2026-09-23：卡片标题固定使用前端模板静态名称，上传后的原始文件名仅用于预览/下载
-->
<template>
  <div class="template-manage">
    <div class="section-title">
      <i class="section-title__bar"></i>
      <span class="section-title__name">模板文件</span>
      <span class="section-title__extra">
        <el-icon><QuestionFilled /></el-icon>
        模板以文件形式下发，支持预览、替换、下载，替换后对新发起的业务即时生效，历史数据不受影响
      </span>
    </div>
    <div class="template-manage__grid">
      <DocFileCard
        v-for="file in templateFiles"
        :key="file.id"
        :file="file"
        @toggle="(enabled) => handleToggle(file, enabled)"
        @preview="handlePreview(file)"
        @replace="triggerUpload(file)"
        @upload="triggerUpload(file)"
      />
    </div>
    <input ref="fileInputRef" type="file" accept=".doc,.docx" hidden @change="handleFileChange" />

    <!-- 文件预览弹窗 -->
    <FileViewer
      v-if="previewVisible"
      v-model="previewVisible"
      :file-url="previewFileUrl"
      :file-name="previewFileName"
      :oss-id="previewOssId"
      :show-download="true"
    />
  </div>
</template>

<script lang="ts" setup name="TemplateManage">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { QuestionFilled } from '@element-plus/icons-vue';
import DocFileCard from './DocFileCard.vue';
import FileViewer from '@/components/FileViewer/index.vue';
import { uploadFile } from '@/api/common/upload';
import { getBusinessTemplate, saveBusinessTemplate, updateBusinessTemplateStatus } from '@/api/dataProperty/websiteManage';
import type { DocFileTag, DocFileVO, WebsiteAgreementVO } from '@/api/dataProperty/websiteManage/types';

/** 固定四条模板：卡片名称/场景/说明由前端维护，接口返回的文件信息合并进来
 *  configFileType：1-数据产品交付方式说明模板 2-使用方认证指南模板 3-提供方认证指南模板 4-服务商认证指南模板 */
const TEMPLATE_TEMPLATES: DocFileVO[] = [
  {
    id: 'delivery-template',
    name: '数据产品交付方式说明模板',
    configFileType: 1,
    fileType: 'DOC',
    tags: [{ label: '后台·上架管理' }],
    uploaded: false,
    enabled: false,
    desc: '卖方发布数据产品时按本模板填写交付说明，内容随产品详情展示给买方。',
    uploadTip: '支持DOC/DOCX格式，文件不超过10MB'
  },
  {
    id: 'identity-template',
    name: '使用方认证指南模板',
    configFileType: 2,
    fileType: 'DOC',
    tags: [{ label: '后台·我的身份' }],
    uploaded: false,
    enabled: false,
    desc: '用户发起数据使用方业务身份申请时按本模板提交材料。',
    uploadTip: '支持DOC/DOCX格式，文件不超过10MB'
  },
  {
    id: 'provider-template',
    name: '提供方认证指南模板',
    configFileType: 3,
    fileType: 'DOC',
    tags: [{ label: '后台·我的身份' }],
    uploaded: false,
    enabled: false,
    desc: '用户发起数据提供方业务身份申请时按本模板提交材料。',
    uploadTip: '支持DOC/DOCX格式，文件不超过10MB'
  },
  {
    id: 'service-provider-template',
    name: '服务商认证指南模板',
    configFileType: 4,
    fileType: 'DOC',
    tags: [{ label: '后台·我的身份' }],
    uploaded: false,
    enabled: false,
    desc: '用户发起数据服务商业务身份申请时按本模板提交材料。',
    uploadTip: '支持DOC/DOCX格式，文件不超过10MB'
  }
];

const cloneTemplates = (): DocFileVO[] => TEMPLATE_TEMPLATES.map((item) => ({ ...item, tags: item.tags.map((tag) => ({ ...tag })) }));

const templateFiles = ref<DocFileVO[]>(cloneTemplates());
/** 本地记录已选文件大小（接口不返回大小时用于卡片标签展示） */
const fileSizeCache = ref<Record<string, string>>({});
const fileInputRef = ref<HTMLInputElement>();
/** 当前待上传/替换的卡片 id */
const pendingFileId = ref<string>();
/** 上传中：避免重复触发 */
const uploading = ref(false);

/** 文件预览弹窗状态 */
const previewVisible = ref(false);
const previewFileUrl = ref<string>('');
const previewFileName = ref<string>('');
const previewOssId = ref<string | number>('');

/** 从 getBusinessTemplate 结果中安全提取列表，兼容 数组 / { data } / { rows } 三种返回形式 */
const extractTemplateList = (res: unknown): WebsiteAgreementVO[] => {
  if (Array.isArray(res)) return res as WebsiteAgreementVO[];
  if (res && typeof res === 'object') {
    const obj = res as { data?: unknown; rows?: unknown };
    if (Array.isArray(obj.data)) return obj.data as WebsiteAgreementVO[];
    if (Array.isArray(obj.rows)) return obj.rows as WebsiteAgreementVO[];
  }
  return [];
};

/** 按文件名后缀推导卡片图标类型，无文件名时沿用卡片默认类型 */
const resolveFileType = (fileName?: string): DocFileVO['fileType'] | undefined => {
  if (!fileName) return undefined;
  return /\.docx?$/i.test(fileName) ? 'DOC' : 'PDF';
};

/** 去掉文件名后缀，避免标题里露出 .doc/.pdf */
const stripExt = (s?: string): string => (s ? s.replace(/\.[^.]+$/, '') : '');

/** 字节数转 KB/MB 展示文案 */
const formatFileSize = (bytes: number): string => {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
};

/** 从接口 file.ext1（JSON 字符串）中解析文件大小，如 {"fileSize":23488} */
const parseExt1FileSize = (ext1?: string): string => {
  if (!ext1) return '';
  try {
    const { fileSize } = JSON.parse(ext1) as { fileSize?: number };
    if (typeof fileSize !== 'number' || fileSize <= 0) return '';
    return formatFileSize(fileSize);
  } catch {
    return '';
  }
};

/** 接口记录是否属于当前卡片：优先按 configFileType 精确匹配，其次按名称模糊匹配 */
const matchRow = (row: WebsiteAgreementVO, template: DocFileVO): boolean => {
  if (template.configFileType != null && row.configFileType != null) {
    return Number(row.configFileType) === template.configFileType;
  }
  const rowName = stripExt(row.fileConfigName || row.agreementName || row.fileName || row.ossIdFileName);
  if (!rowName) return false;
  return rowName.includes(template.name) || template.name.includes(rowName);
};

/** 把接口配置合并到卡片上：保留卡片展示文案，仅覆盖文件运行态 */
const mergeTemplate = (template: DocFileVO, row?: WebsiteAgreementVO): DocFileVO => {
  // 同时兼容后端返回的 fileName / ossIdFileName / file.originalName
  const apiFileName = row?.fileName ?? row?.ossIdFileName ?? row?.file?.originalName ?? '';
  const uploaded = Boolean(row?.ossId);
  // 文件大小：优先接口 file.ext1，其次本地缓存（刚上传未重查时兜底）
  const fileSize = parseExt1FileSize(row?.file?.ext1) || fileSizeCache.value[template.id];

  // 场景标签保留，第二个标签展示文件大小或上传状态
  const tags: DocFileTag[] = template.tags.filter((tag) => tag.label.startsWith('后台·'));
  tags.push(uploaded ? { label: fileSize || '已上传' } : { label: '未上传', type: 'info' });

  return {
    ...template,
    fileConfigId: row?.fileConfigId,
    fileType: resolveFileType(apiFileName) ?? template.fileType,
    tags,
    uploaded,
    enabled: row?.status === 1,
    updateName: row?.updateName,
    ossId: row?.ossId == null ? undefined : String(row.ossId),
    fileUrl: row?.ossIdFileUrl ?? row?.file?.url,
    uploadTip: uploaded ? undefined : template.uploadTip,
    fileSize,
    // 卡片标题始终使用前端维护的模板静态名称，避免上传/替换后被接口返回的文件名覆盖
    name: template.name,
    // 保留上传后的原始文件名（含后缀），供预览/下载识别文件类型与保存命名
    fileName: apiFileName
  };
};

/** 查询业务模板文件：返回的记录优先按 configFileType 精确落到对应卡片，其次按名称匹配，均未命中才按顺序兜底 */
const loadTemplateList = async () => {
  try {
    const res = await getBusinessTemplate();
    const rows = extractTemplateList(res);

    const matched: number[] = new Array(TEMPLATE_TEMPLATES.length).fill(-1);
    const used = new Set<number>();
    // 第一轮：configFileType / 名称精确匹配
    TEMPLATE_TEMPLATES.forEach((template, index) => {
      const rowIndex = rows.findIndex((row, i) => !used.has(i) && matchRow(row, template));
      if (rowIndex >= 0) {
        matched[index] = rowIndex;
        used.add(rowIndex);
      }
    });
    let cursor = 0;
    TEMPLATE_TEMPLATES.forEach((_, index) => {
      if (matched[index] >= 0) return;
      while (cursor < rows.length && used.has(cursor)) cursor += 1;
      if (cursor < rows.length) {
        matched[index] = cursor;
        used.add(cursor);
      }
    });

    templateFiles.value = TEMPLATE_TEMPLATES.map((template, index) =>
      mergeTemplate(template, matched[index] >= 0 ? rows[matched[index]] : undefined)
    );
  } catch (error) {
    console.error('[TemplateManage] 加载业务模板文件失败:', error);
    ElMessage.error('业务模板加载失败');
    templateFiles.value = cloneTemplates();
  }
};

onMounted(() => {
  loadTemplateList();
});

const triggerUpload = (file: DocFileVO) => {
  if (uploading.value) return;
  pendingFileId.value = file.id;
  fileInputRef.value?.click();
};

/** 选择文件后：校验 → 上传 OSS 拿 ossId → 调用 save 接口落库 → 重新拉取 */
const handleFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  const target = templateFiles.value.find((item) => item.id === pendingFileId.value);
  pendingFileId.value = undefined;
  if (!target) return;

  if (!/\.(docx?)$/i.test(file.name)) {
    ElMessage.warning('仅支持 DOC/DOCX 格式的文件');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('文件大小不能超过 10MB');
    return;
  }

  uploading.value = true;
  try {
    const { ossId } = await uploadFile(file);
    // fileConfigId 仅修改（替换）时必传；新增时必传 configFileType 标识模板类型
    await saveBusinessTemplate({
      ...(target.fileConfigId != null ? { fileConfigId: target.fileConfigId } : { configFileType: target.configFileType }),
      ossId,
      status: 1
    });
    fileSizeCache.value[target.id] = `${Math.max(1, Math.round(file.size / 1024))}KB`;
    ElMessage.success(`「${target.name}」上传成功`);
    await loadTemplateList();
  } catch (error) {
    console.error('[TemplateManage] 模板文件上传失败:', error);
    ElMessage.error('文件上传失败');
  } finally {
    uploading.value = false;
  }
};

/** 启停切换：调用状态接口，成功后就地更新，失败回滚 */
const handleToggle = async (file: DocFileVO, enabled: boolean) => {
  if (file.fileConfigId == null) {
    ElMessage.warning('请先上传文件后再启用');
    return;
  }
  const prevEnabled = file.enabled;
  try {
    await updateBusinessTemplateStatus({ fileConfigId: file.fileConfigId, status: enabled ? 1 : 0 });
    file.enabled = enabled;
    ElMessage.success(enabled ? `「${file.name}」已启用` : `「${file.name}」已停用`);
  } catch (error) {
    console.error('[TemplateManage] 切换模板启用状态失败:', error);
    ElMessage.error('状态切换失败');
    file.enabled = prevEnabled;
  }
};

const handlePreview = (file: DocFileVO) => {
  if (!file.uploaded) {
    ElMessage.warning('文件尚未上传，无法预览');
    return;
  }
  previewFileUrl.value = file.fileUrl ?? '';
  // 预览/下载用上传时的原始文件名（带后缀），避免拿模板名称（无后缀）导致识别失败
  previewFileName.value = file.fileName ?? file.name;
  previewOssId.value = file.ossId ?? '';
  previewVisible.value = true;
};
</script>

<style lang="scss" scoped>
.template-manage {
  padding-top: 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  margin-bottom: 16px;
  border-radius: 4px;
  background: #f7f9fc;

  &__bar {
    flex-shrink: 0;
    width: 3px;
    height: 19px;
    border-radius: 2px;
    background: var(--el-color-primary);
  }

  &__name {
    color: #333333;
    font-size: 18px;
    font-weight: 600;
  }

  &__extra {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: #999999;
    font-size: 14px;

    .el-icon {
      color: #c0c4cc;
    }
  }
}

.template-manage__grid {
  display: grid;
  /* 一行 4 个卡片 */
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;

  @media (max-width: 1280px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (max-width: 960px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}
</style>
