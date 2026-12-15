<!--
  标题：         TemplateDetail.vue
  功能：         合同模版详情展示
  说明：         通过路由参数 id 查询模版详情，展示基本信息；文件名点击弹窗预览
  当前版本：     1.4
  开发信息：     Created by 李杰 on 2026-06-18
  修改记录：
  修改人：        李杰
    -  2026-06-18：完成合同模版详情页面
    -  2026-06-24：优化返回头部样式，标题不加粗，使用img图标，优化合同正文标题和内容样式
  修改人：        郭旭东
    -  2026-07-14：对接 GET /data-trade/contractTemplate/{id}
    -  2026-07-14：删除导出模版相关代码
    -  2026-07-15：移除年份、行业、版本号相关展示
    -  2026-07-15：按 fileUrlOssIdFileUrl 支持正文预览与下载
    -  2026-07-15：改为本地预览（去掉 Office Online）
    -  2026-07-15：文件预览抽公共组件 FilePreview
    -  2026-07-20：移除接口字段映射，前端字段对齐接口；按规范重命名为 TemplateDetail.vue
    -  2026-07-28：合同正文预览改为公共组件 FileViewer
    -  2026-08-14：类型字段改用 selectDictLabel 做字典转换
    -  2026-09-10：主内容字体统一 14px，返回栏 16px
  修改人：        郭旭东
    -  2026-09-13：合同正文预览补传 fileName，修复无后缀 oss 地址无法识别 PDF 的问题
    -  2026-09-14：合同正文预览区域固定高度 640px，页面改为可滚动以容纳更大预览空间
    -  2026-09-14：删除合同正文预览板块；基本信息「文件」展示文件名，点击 FileViewer 弹窗预览并下载
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-17：整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
    -  2026-10-22：状态文案与列表对齐，0 展示为已下架
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />
      <div class="detail-card">
        <div class="section-title">基本信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">模版编号：</span>
                <span class="info-value">{{ detail.templateNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">合同名称：</span>
                <span class="info-value">{{ detail.templateName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">类型：</span>
                <span class="info-value">{{ templateTypeLabel }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">状态：</span>
                <span class="info-value">
                  <dict-tag :options="contract_template_status" :value="detail.status" />
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">文件：</span>
                <span class="info-value">
                  <el-link v-if="detail.fileName" type="primary" :underline="false" class="file-name-link" @click="handlePreviewFile">
                    {{ detail.fileName }}
                  </el-link>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">创建人：</span>
                <span class="info-value">{{ detail.createByName || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">创建时间：</span>
                <span class="info-value">{{ detail.createTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <FileViewer
      v-model="previewVisible"
      :file-url="previewFileUrl"
      :file-name="detail.fileName"
      :oss-id="detail.fileUrlOssId"
      :show-download="true"
    />
  </div>
</template>

<script lang="ts" setup name="DataTradeTemplateDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar } from '@trustspace/components';
import { getContractTemplate } from '@/api/dataTrade/contract/template';
import type { DtContractTemplateVo } from '@/api/dataTrade/contract/template/types';
import { selectDictLabel } from '@/utils/ruoyi';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_contract_template_type, contract_template_status } = toRefs<any>(proxy?.useDict('dt_contract_template_type', 'contract_template_status'));

const loading = ref(false);
const previewVisible = ref(false);
const detail = reactive<DtContractTemplateVo>({});

const templateTypeLabel = computed(() => {
  const type = detail.templateType;
  if (type == null || type === '') {
    return '无';
  }
  return selectDictLabel(dt_contract_template_type.value || [], type) || String(type);
});

/**
 * FileViewer 优先用 fileName 识别类型；fileUrl 常为 /resource/oss/download/{ossId} 无真实后缀。
 * 无扩展名时用 fileName 拼伪路径做兜底（实际下载仍走 ossId）。
 */
const previewFileUrl = computed(() => {
  const url = detail.fileUrlOssIdFileUrl || detail.fileUrl || '';
  const pureUrl = url.split('?')[0];
  const lastSegment = pureUrl.split('/').pop() || '';
  if (lastSegment && /\.[a-zA-Z0-9]+$/.test(lastSegment)) {
    return url;
  }
  if (detail.fileName) {
    return `/${detail.fileName}`;
  }
  return url;
});

const hasPreviewFile = computed(() => !!(previewFileUrl.value || detail.fileUrlOssId));

/** 点击文件名：有可预览源时打开 FileViewer 弹窗 */
const handlePreviewFile = () => {
  if (!hasPreviewFile.value) {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewVisible.value = true;
};

const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) {
    ElMessage.warning('缺少合同模板 ID');
    return;
  }

  loading.value = true;
  try {
    const res = await getContractTemplate(id);
    const vo = res.data;
    if (!vo) {
      throw new Error('详情数据为空');
    }
    Object.assign(detail, vo);
  } catch (err) {
    console.error('获取合同模板详情失败：', err);
    Object.keys(detail).forEach((key) => {
      delete (detail as Record<string, unknown>)[key];
    });
  } finally {
    loading.value = false;
  }
};

const goBack = () => {
  router.back();
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.file-name-link {
  font-size: 14px;
  vertical-align: baseline;
}
</style>
