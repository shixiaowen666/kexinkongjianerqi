<!--
  标题：         transferDetail.vue
  功能：         转让登记详情展示（转让方 / 受让方 / 证明文件）
  说明：         转让方绑详情主表；受让方绑 dataPropertyTransVo
  当前版本：     1.2
  创建信息：     Created by 杨一良 on 2026-08-18
  修改记录：
  修改人：        杨一良
    -  2026-08-18：按原型补齐转让登记详情字段，对接 dataPropertyTransVo
    -  2026-08-18：转让/受让权利解析 typeInfo，仅展示值为 1 的权利
    -  2026-08-28：转让方/受让方类型统一用字典 dt_org_type 回显
    -  2026-09-04：转让详情去掉权利有效期；证明文件合并展示主附件与 other 附件（不去重）
    -  2026-09-13：受让方视角（ownership=0）下对调转让方/受让方人员展示，避免取反
    -  2026-09-16：复原人员展示映射（转让方←主表，受让方←TransVo），去掉 ownership 视角对调
    -  2026-09-23：权利标识按字符串比较，避免数字 1 显示成无
    -  2026-10-12：权利行使范围兼容区划编码与历史名称路径
-->
<template>
  <div class="info-panel">
    <div class="change-info-panel change-info-panel--before">
      <div class="sub-section-title">转让方信息</div>
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">转让方名称：</span>
          <span class="info-value">{{ detail.applicantName || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">转让方类型：</span>
          <span class="info-value">{{ orgTypeLabel(detail.applicantType) }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">证件号码：</span>
          <span class="info-value">{{ detail.applicantCertNo || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">联系人：</span>
          <span class="info-value">{{ detail.applicantContactName || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">联系电话：</span>
          <span class="info-value">{{ detail.applicantPhone || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">联系地址：</span>
          <span class="info-value">{{ detail.applicantAddress || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">转让权利：</span>
          <span class="info-value">{{ transferorRightsText }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">转让数据范围：</span>
          <span class="info-value">{{ transferDataScope }}</span>
        </div>
      </div>
    </div>

    <div class="change-info-panel change-info-panel--after">
      <div class="sub-section-title">受让方信息</div>
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">受让方名称：</span>
          <span class="info-value">{{ transVo.applicantName || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">受让方类型：</span>
          <span class="info-value">{{ orgTypeLabel(transVo.applicantType) }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">证件号码：</span>
          <span class="info-value">{{ transVo.applicantCertNo || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">联系人：</span>
          <span class="info-value">{{ transVo.applicantContactName || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">联系电话：</span>
          <span class="info-value">{{ transVo.applicantPhone || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">联系地址：</span>
          <span class="info-value">{{ transVo.applicantAddress || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">受让权利：</span>
          <span class="info-value">{{ transfereeRightsText }}</span>
        </div>
        <div class="info-item wide-item">
          <span class="info-label">权利行使范围：</span>
          <span class="info-value">{{ exerciseScopeText }}</span>
        </div>
        <div class="info-item wide-item">
          <span class="info-label">补充约定说明：</span>
          <span class="info-value">{{ supplementRemarkText }}</span>
        </div>
      </div>
    </div>

    <div class="change-info-panel">
      <div class="sub-section-title">转让方证明文件</div>
      <div class="proof-file-list">
        <template v-if="transferorFiles.length">
          <el-link
            v-for="(file, idx) in transferorFiles"
            :key="`transferor-${file.ossId || file.name}-${idx}`"
            type="primary"
            :underline="false"
            @click="handlePreviewFile(file)"
          >
            <el-icon><Document /></el-icon>
            {{ file.name || '无' }}
          </el-link>
        </template>
        <span v-else>无</span>
      </div>
    </div>

    <div class="change-info-panel">
      <div class="sub-section-title">受让方证明文件</div>
      <div class="proof-file-list">
        <template v-if="transfereeFiles.length">
          <el-link
            v-for="(file, idx) in transfereeFiles"
            :key="`transferee-${file.ossId || file.name}-${idx}`"
            type="primary"
            :underline="false"
            @click="handlePreviewFile(file)"
          >
            <el-icon><Document /></el-icon>
            {{ file.name || '无' }}
          </el-link>
        </template>
        <span v-else>无</span>
      </div>
    </div>
  </div>

  <FileViewer v-model="previewVisible" :file-url="previewUrl" :file-name="previewName" :oss-id="previewOssId" />
</template>

<script lang="ts" setup name="TransferDetail">
import { computed, getCurrentInstance, onMounted, ref, toRefs } from 'vue';
import { Document } from '@element-plus/icons-vue';
import { resolveDataPropertyTransVo, type DataPropertyVo } from '@/api/dataProperty/registration';
import { resolveOssEchoFiles, type DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';
import { formatAreaScope, loadAreaTree, type AreaTreeNode } from '@/api/system/area';

const props = defineProps<{
  /** 登记详情（含 dataPropertyTransVo） */
  detail: DataPropertyVo;
}>();

const { proxy } = getCurrentInstance() as any;
/** 字典：转让方 / 受让方类型统一 dt_org_type */
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));

const PREVIEWABLE_EXTS = ['pdf', 'xls', 'xlsx', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
const previewVisible = ref(false);
const previewUrl = ref('');
const previewName = ref('');
const previewOssId = ref<string | number>('');

/** 合并多组 fileJson 直接展示（不去重） */
const resolveProofFiles = (...lists: Array<DataPropertyOssFileJsonItem[] | null | undefined>) => {
  const fileJson = lists.flatMap((list) => (Array.isArray(list) ? list : [])).filter(Boolean);
  return resolveOssEchoFiles({ fileJson });
};
/** 字典回显（兼容 value / label） */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const list = dict || [];
  const byValue = list.find((item) => String(item.value) === String(value));
  if (byValue) return byValue.label;
  const byLabel = list.find((item) => item.label === String(value));
  return byLabel?.label ?? String(value);
};

/** 转让方 / 受让方类型回显 */
const orgTypeLabel = (value?: string | number) => dictLabel(dt_org_type.value, value);

/** 权利标识：typeInfo JSON 优先，仅展示值为 1 的项 */
const RIGHT_FLAG_LABELS = [
  { key: 'ownership', label: '持有权' },
  { key: 'usageRights', label: '使用权' },
  { key: 'managementRights', label: '经营权' }
] as const;

type RightFlagSource = {
  typeInfo?: string;
  ownership?: string;
  usageRights?: string;
  managementRights?: string;
};

/** 解析 typeInfo（接口返回 JSON 字符串） */
const parseTypeInfo = (typeInfo?: string | null): Record<string, string> => {
  if (!typeInfo) return {};
  try {
    const parsed = JSON.parse(typeInfo) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value ?? '')]));
  } catch {
    return {};
  }
};

/** 取出值为 1 的权利文案 */
const formatRightsText = (source?: RightFlagSource | null) => {
  if (!source) return '无';
  const flags = parseTypeInfo(source.typeInfo);
  const labels = RIGHT_FLAG_LABELS.map((item) => {
    const flag = flags[item.key] ?? source[item.key];
    return String(flag ?? '') === '1' ? item.label : '';
  }).filter(Boolean);
  return labels.length ? labels.join('、') : '无';
};

const getFileExtension = (url?: string) => {
  if (!url) return '';
  const pureUrl = url.split('?')[0];
  const match = pureUrl.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : '';
};

const canPreviewFile = (url?: string) => PREVIEWABLE_EXTS.includes(getFileExtension(url));

/** 转让第三方数据 */
const transVo = computed(() => resolveDataPropertyTransVo(props.detail.dataPropertyTransVo));

/** 转让权利：优先第三方 typeInfo，否则主表 */
const transferorRightsText = computed(() => formatRightsText(transVo.value.typeInfo ? transVo.value : props.detail));

/** 受让权利：与转让权利一致（typeInfo 标识为 1 的项） */
const transfereeRightsText = computed(() => {
  const fromTrans = formatRightsText(transVo.value);
  return fromTrans === '无' ? transferorRightsText.value : fromTrans;
});

const transferDataScope = computed(() => transVo.value.transferScopeOfData || props.detail.transferScopeOfData || '无');

const areaTree = ref<AreaTreeNode[]>([]);

/** 已有区划树则复用；上次失败则重新请求 */
const ensureAreaTree = () => {
  if (areaTree.value.length) return;
  loadAreaTree()
    .then((tree) => {
      areaTree.value = tree;
    })
    .catch(() => {
      areaTree.value = [];
    });
};

onMounted(ensureAreaTree);
onActivated(ensureAreaTree);

const exerciseScopeText = computed(() => {
  const raw = transVo.value.transferGeographicalScope || transVo.value.geographicalScope || props.detail.transferGeographicalScope;
  return formatAreaScope(raw, areaTree.value) || '无';
});

const supplementRemarkText = computed(() => transVo.value.remark || props.detail.remark || '无');

/** 转让方证明文件：transFileJson + transOtherFileJson */
const transferorFiles = computed(() => resolveProofFiles(props.detail.transFileJson, props.detail.transOtherFileJson));

/** 受让方证明文件：fileJson + otherFileJson */
const transfereeFiles = computed(() => resolveProofFiles(transVo.value.fileJson, transVo.value.otherFileJson));

/** 预览证明文件 */
const handlePreviewFile = (file: { name?: string; url?: string; ossId?: string }) => {
  if (!file.url && !file.ossId) return;
  previewName.value = file.name || '';
  previewOssId.value = file.ossId || '';
  previewUrl.value = file.url || '';
  if (file.url && !file.ossId && !canPreviewFile(file.url)) {
    window.open(file.url, '_blank', 'noopener,noreferrer');
    return;
  }
  previewVisible.value = true;
};
</script>

<style lang="scss" scoped>
.change-info-panel {
  margin-top: 16px;
  padding: 16px 12px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;

  &:first-child {
    margin-top: 0;
  }

  &--before {
    border-color: #177fff;
  }

  &--after {
    border-color: #dcdfe6;
  }
}

.proof-file-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
  min-height: 24px;
  padding-bottom: 4px;
  color: #111827;
  font-size: 14px;
  line-height: 24px;

  .el-link {
    font-size: 14px;
  }
}
</style>
