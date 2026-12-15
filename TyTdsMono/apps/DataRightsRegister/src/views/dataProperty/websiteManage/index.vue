<!--
  标题：      index.vue
  功能：      网站管理
  说明：      提供网站基础信息编辑、Logo 上传与保存能力
  当前版本：   1.0
  开发信息：   Created by anran 2026-06-12
  修改记录：
  修改人：        anran
    -  2026-06-12：将页面逻辑与 mock 数据合并到 index.vue，移除 TS 依赖
    -  2026-06-23：按证书管理详情页面样式风格修改；用户协议/隐私政策改用Editor组件；上传组件改为drag样式
  修改人：        杨一良
    -  2026-07-21：网站管理接口联调（详情/保存/协议与隐私政策上传）；页面逻辑合并至主文件
    -  2026-07-31：Logo 上传按文件名去重
    -  2026-08-04：Logo 上传改为 DragFileUpload 组件
    -  2026-08-27：按 OSS 类型 data_property_website 限制可上传文件格式
    -  2026-09-14：联系邮箱增加邮箱格式校验
    -  2026-09-28：网站 Logo 标签改为左侧对齐其它表单项
    -  2026-09-28：Logo 上传区宽度与版权信息等通栏字段对齐
-->
<template>
  <div class="detail-page-layout" v-loading="loading">
    <div class="detail-page-body">
      <el-form ref="websiteFormRef" :model="form" :rules="rules" class="website-form">
        <div class="section-block">
          <div class="page-title">基本信息</div>

          <div class="form-panel">
            <el-row :gutter="20">
              <el-col :span="10">
                <el-form-item label="网站名称" prop="siteName">
                  <el-input v-model="form.siteName" class="form-input" maxlength="50" placeholder="请输入网站名称" />
                </el-form-item>
              </el-col>
              <el-col :span="10">
                <el-form-item label="备案号" prop="icpRecord">
                  <el-input v-model="form.icpRecord" class="form-input" maxlength="50" placeholder="请输入备案号" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="20">
                <el-form-item label="版权信息" prop="copyrightText" class="full-width-field">
                  <el-input v-model="form.copyrightText" class="form-input" maxlength="100" placeholder="请输入版权信息" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="20">
                <el-form-item label="网站Logo" prop="ossId" class="logo-field">
                  <drag-file-upload
                    v-model="form.ossId"
                    :file-type="logoFileTypes"
                    :file-size="0.5"
                    :file-name="form.logoFileName"
                    :file-url="form.logoUrl"
                    tip="只能上传jpg/png文件，且不能超过500kb"
                    :http-request="handleOssUpload"
                    @uploaded="handleLogoUploaded"
                    @removed="handleLogoRemoved"
                  />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </div>

        <div class="section-block">
          <div class="page-title">联系方式</div>

          <div class="form-panel form-panel-compact">
            <el-row :gutter="20">
              <el-col :span="10">
                <el-form-item label="联系方式" prop="contactPhone">
                  <el-input v-model="form.contactPhone" class="form-input" maxlength="30" placeholder="请输入联系方式" />
                </el-form-item>
              </el-col>
              <el-col :span="10">
                <el-form-item label="联系邮箱" prop="contactEmail">
                  <el-input v-model="form.contactEmail" class="form-input" maxlength="50" placeholder="请输入联系邮箱" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="20">
              <el-col :span="20">
                <el-form-item label="联系地址" prop="contactAddress" class="full-width-field">
                  <el-input v-model="form.contactAddress" class="form-input" maxlength="100" placeholder="请输入联系地址" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </div>

        <div class="section-block">
          <div class="page-title">用户协议</div>

          <div class="form-panel form-panel-editor">
            <el-form-item prop="userAgreement" class="text-panel-field">
              <Editor v-model="form.userAgreement" :min-height="300" />
            </el-form-item>
          </div>
        </div>

        <div class="section-block">
          <div class="page-title">隐私政策</div>

          <div class="form-panel form-panel-editor">
            <el-form-item prop="privacyPolicy" class="text-panel-field">
              <Editor v-model="form.privacyPolicy" :min-height="300" />
            </el-form-item>
          </div>
        </div>
      </el-form>
    </div>

    <div class="detail-page-footer">
      <el-button type="primary" plain :disabled="saving || loading" @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </div>
  </div>
</template>

<script setup name="DataPropertyWebsiteManage" lang="ts">
import { getCurrentInstance, nextTick, onMounted, reactive, ref } from 'vue';
import type { FormRules } from 'element-plus';
import {
  downloadWebsiteContent,
  getWebsiteDetail,
  saveOrUpdateWebsite,
  uploadWebsiteContent,
  type DataPropertyWebsiteVo,
  type WebsiteContentType,
  type WebsiteDetailResult
} from '@/api/dataProperty/website';
import Editor from '@/components/Editor/index.vue';
import { normalizeHtmlContent } from '@/utils/htmlContent';
import { uploadDataPropertyOssFile, resolveOssEchoFile, DATA_PROPERTY_OSS_FILE_TYPES } from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';
import { validEmail } from '@/utils/validate';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const websiteFormRef = ref();
const logoFileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property_website];

const form = reactive({
  websiteId: undefined as string | number | undefined,
  siteName: '',
  icpRecord: '',
  copyrightText: '',
  logoUrl: '',
  ossId: '',
  logoFileName: '',
  contactPhone: '',
  contactEmail: '',
  contactAddress: '',
  userAgreement: '',
  privacyPolicy: ''
});
const loading = ref(false);
const saving = ref(false);

/** 联系邮箱：必填且须为合法邮箱 */
const validateContactEmail = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  const email = String(value || '').trim();
  if (!email) {
    callback(new Error('请输入联系邮箱'));
    return;
  }
  if (!validEmail(email)) {
    callback(new Error('请输入正确的邮箱地址'));
    return;
  }
  callback();
};

const rules: FormRules = {
  siteName: [{ required: true, message: '请输入网站名称', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请输入联系方式', trigger: 'blur' }],
  contactEmail: [{ required: true, validator: validateContactEmail, trigger: 'blur' }]
};

const saveFieldProps = ['siteName', 'contactPhone', 'contactEmail'] as const;

/** 解析协议/政策下载内容 */
const parseDownloadContent = (content: unknown) => {
  if (typeof content !== 'string' || !content.trim()) return '';
  const trimmed = content.trim();
  // 接口失败时可能直接返回 JSON 错误体
  if (trimmed.startsWith('{') && trimmed.includes('"code"')) {
    try {
      const rsp = JSON.parse(trimmed) as { code?: number; msg?: string };
      if (rsp.code != null && rsp.code !== 200) return '';
    } catch {
      return '';
    }
    return '';
  }
  return normalizeHtmlContent(content);
};

/** 下载用户协议或隐私政策（无网站数据时不请求） */
const loadWebsiteContent = async (type: WebsiteContentType, websiteId?: string | number) => {
  if (websiteId == null || websiteId === '') return '';
  try {
    return parseDownloadContent(await downloadWebsiteContent(type));
  } catch {
    return '';
  }
};

/** 从接口响应中取 websiteId（兼容 data / data.websiteId / data.id / id） */
const extractWebsiteId = (res: unknown): string | number | undefined => {
  if (res == null) return undefined;
  if (typeof res === 'string' || typeof res === 'number') {
    return res === '' ? undefined : res;
  }
  if (typeof res !== 'object') return undefined;

  const body = res as Record<string, unknown>;
  const data = body.data;

  if (typeof data === 'string' || typeof data === 'number') {
    if (data !== '') return data;
  } else if (data && typeof data === 'object') {
    const dataObj = data as Record<string, unknown>;
    const fromData = dataObj.websiteId ?? dataObj.id;
    if (typeof fromData === 'string' || typeof fromData === 'number') {
      if (fromData !== '') return fromData;
    }
  }

  const fromRoot = body.websiteId ?? body.id;
  if (typeof fromRoot === 'string' || typeof fromRoot === 'number') {
    if (fromRoot !== '') return fromRoot;
  }
  return undefined;
};

/** 将详情写入表单（无数据时保持空白） */
const applyWebsiteDetail = (detail?: DataPropertyWebsiteVo | null) => {
  if (!detail) return;
  form.websiteId = detail.websiteId;
  form.siteName = detail.siteName ?? '';
  form.icpRecord = detail.icpRecord ?? '';
  form.copyrightText = detail.copyrightText ?? '';
  const echo = resolveOssEchoFile(detail);
  form.logoUrl = echo.url;
  form.ossId = echo.ossId;
  form.logoFileName = echo.name || '';
  form.contactPhone = detail.contactPhone ?? '';
  form.contactEmail = detail.contactEmail ?? '';
  form.contactAddress = detail.contactAddress ?? '';
};

/** 重置表单为空白（首次无数据） */
const resetForm = () => {
  form.websiteId = undefined;
  form.siteName = '';
  form.icpRecord = '';
  form.copyrightText = '';
  form.logoUrl = '';
  form.ossId = '';
  form.logoFileName = '';
  form.contactPhone = '';
  form.contactEmail = '';
  form.contactAddress = '';
  form.userAgreement = '';
  form.privacyPolicy = '';
};

/** 初始化网站信息表单 */
const initForm = async () => {
  loading.value = true;
  try {
    resetForm();
    const detailRes = (await getWebsiteDetail()) as WebsiteDetailResult;
    const detail = detailRes?.data ?? null;

    // 第一次进来没有网站数据时接口返回 data: null，保持空表单，不请求协议/政策下载
    if (!detail) return;

    applyWebsiteDetail(detail);

    const [userAgreement, privacyPolicy] = await Promise.all([
      loadWebsiteContent('userAgreement', detail.websiteId),
      loadWebsiteContent('privacyPolicy', detail.websiteId)
    ]);
    form.userAgreement = userAgreement;
    form.privacyPolicy = privacyPolicy;
  } catch {
    resetForm();
  } finally {
    loading.value = false;
  }
};

/** 上传用户协议或隐私政策内容（必须带 websiteId） */
const uploadContent = async (type: WebsiteContentType, content: string, websiteId: string | number) => {
  await uploadWebsiteContent(type, content, String(websiteId));
};

/** Logo 业务 OSS 上传 */
const handleOssUpload: DragFileUploadHttpRequest = async ({ file, onProgress }) => {
  const res = await uploadDataPropertyOssFile('data_property_website', file, { onProgress });
  return {
    ossId: res.ossId,
    fileName: res.originalName || res.name || file.name,
    url: res.url
  };
};

/** Logo 上传成功 */
const handleLogoUploaded = (data: DragFileUploadResult) => {
  form.logoUrl = data.url || '';
  form.logoFileName = data.fileName || '';
  nextTick(() => {
    websiteFormRef.value?.validateField('ossId');
  });
};

/** Logo 删除 */
const handleLogoRemoved = () => {
  form.logoUrl = '';
  form.logoFileName = '';
  nextTick(() => {
    websiteFormRef.value?.validateField('ossId');
  });
};

/** 保存网站信息：先 saveOrUpdate 拿到 websiteId，再串行上传协议/政策 */
const handleSave = async () => {
  try {
    await websiteFormRef.value?.validateField([...saveFieldProps]);
  } catch {
    return;
  }

  saving.value = true;
  try {
    const savePayload = {
      siteName: form.siteName,
      icpRecord: form.icpRecord,
      copyrightText: form.copyrightText,
      ossId: form.ossId,
      contactPhone: form.contactPhone,
      contactEmail: form.contactEmail,
      contactAddress: form.contactAddress,
      // 首次保存不传 websiteId，由后端生成后返回
      ...(form.websiteId != null && form.websiteId !== '' ? { websiteId: form.websiteId } : {})
    };

    const saveRes = await saveOrUpdateWebsite(savePayload);
    const websiteId = extractWebsiteId(saveRes) ?? form.websiteId;
    if (websiteId == null || websiteId === '') {
      throw new Error('未返回网站ID');
    }

    form.websiteId = websiteId;

    // 必须等 saveOrUpdate 成功并拿到 websiteId 后再调用 uploadContent
    await uploadContent('userAgreement', form.userAgreement, websiteId);
    await uploadContent('privacyPolicy', form.privacyPolicy, websiteId);
    proxy?.$modal?.msgSuccess('保存成功');
  } finally {
    saving.value = false;
  }
};

/** 取消编辑，重新加载数据 */
const handleCancel = async () => {
  await initForm();
  nextTick(() => {
    websiteFormRef.value?.clearValidate();
  });
};

onMounted(() => {
  initForm();
});
</script>

<style scoped lang="scss">
.section-block {
  margin-bottom: 18px;
}

.page-title {
  position: relative;
  margin-bottom: 16px;
  padding-left: 10px;
  font-weight: normal;
  font-size: 16px;
  color: #333333;
  text-align: left;
  font-style: normal;
  text-transform: none;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.form-panel,
.form-panel-compact,
.form-panel-editor {
  margin-top: 18px;
  padding: 18px 14px 22px;
  background: #fff;
  border-radius: var(--el-border-radius-base);
}

.form-panel {
  min-height: auto;
}

.form-panel-compact {
  min-height: auto;
}

.form-panel-editor {
  min-height: auto;
  padding: 18px 14px 28px;
}

.website-form {
  width: 100%;
}

.full-width-field {
  grid-column: 1 / -1;
}

.logo-field {
  margin-top: 0;
  align-items: flex-start;

  :deep(.el-form-item__label) {
    align-items: flex-start;
    height: auto;
    line-height: 22px;
    padding-top: 8px;
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
  }

  :deep(.drag-file-upload) {
    width: 100%;
    max-width: 100%;
  }
}

.text-panel-field {
  margin-bottom: 0;
}

.detail-page-body {
  padding-top: 8px;
}
:deep(.el-form-item) {
  margin-bottom: 16px;
}
:deep(.el-form-item__label) {
  width: 82px;
  text-align: right;
  display: inline-block;
}
:deep(.el-input__wrapper) {
  min-height: 36px !important;
  border-radius: 6px !important;
}
</style>
