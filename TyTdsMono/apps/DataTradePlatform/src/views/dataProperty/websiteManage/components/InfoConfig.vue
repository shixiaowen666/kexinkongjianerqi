<!--
  标题：      信息配置
  功能：      门户底部联系方式、二维码、服务费比例、收款账户信息维护
  说明：      门户底部信息对接 /dataTradeWebsite/portal-info；
              服务费与收款账户对接 /dataTradeWebsite/service-fee；保存两个接口互不重复提交
  当前版本：  1.4
   创建信息：  Created by CodeBuddy on 2026-09-20
   修改记录：  CodeBuddy - 2026-09-20：按新视觉稿调整区块标题条、二维码布局、服务费与账户区
                CodeBuddy - 2026-09-21：门户底部信息与服务费/收款账户拆为两个接口，二维码本地预览保存时再上传 OSS
                CodeBuddy - 2026-09-21：二维码上传改用 el-upload 即传即回填 ossId，参考 NewsDialog 视图片实现
                CodeBuddy - 2026-09-21：二维码缩略图支持点击放大预览（el-image-viewer）
                CodeBuddy - 2026-09-22：保存前校验微信公众号二维码与小程序码必填
-->
<template>
  <div class="info-config" v-loading="isLoading">
    <!-- 门户底部信息 -->
    <div class="section-block">
      <div class="section-title">
        <i class="section-title__bar"></i>
        <span class="section-title__name">门户底部信息</span>
      </div>
      <div class="section-sub-title">联系方式</div>
      <el-form ref="contactFormRef" :model="contactInfo" :rules="contactRules" label-position="top" class="contact-form">
        <div class="info-grid info-grid--3">
          <el-form-item label="联系邮箱" prop="contactEmail">
            <el-input v-model="contactInfo.contactEmail" placeholder="请输入联系邮箱" />
          </el-form-item>
          <el-form-item label="联系电话" prop="contactPhone">
            <el-input v-model="contactInfo.contactPhone" placeholder="请输入联系电话" />
          </el-form-item>
          <el-form-item label="工作时间">
            <el-input v-model="contactInfo.workTime" placeholder="请输入工作时间" />
          </el-form-item>
          <el-form-item label="联系地址" prop="contactAddress" class="is-full">
            <el-input v-model="contactInfo.contactAddress" placeholder="请输入联系地址" />
          </el-form-item>
        </div>
      </el-form>

      <div class="section-sub-title">公众号与小程序</div>
      <div class="qr-list">
        <div class="qr-item">
          <div class="qr-item__label"><span class="is-required">* </span>微信公众号二维码</div>
          <el-upload
            v-model:file-list="wechatFileList"
            class="qr-uploader"
            :class="{ 'is-full': wechatFileList.length >= imageLimit }"
            list-type="picture-card"
            :action="uploadFileUrl"
            :headers="headers"
            accept="image/png,image/jpeg"
            :limit="imageLimit"
            :before-upload="beforeImageUpload"
            :on-success="handleWechatImageSuccess"
            :on-remove="handleWechatImageRemove"
            :on-preview="handleQrPreview"
            :on-exceed="() => ElMessage.warning(`最多上传 ${imageLimit} 张图片`)"
          >
            <div class="upload-trigger">
              <el-icon><Plus /></el-icon>
              <span class="upload-text">上传图片</span>
            </div>
          </el-upload>
          <div class="qr-item__guide">
            <div class="qr-item__guide-title">配置说明</div>
            <p>1. 二维码图片保存后自动发布至推广门户</p>
            <p>2. 同一时间仅保存一张有效图片</p>
            <p>3. 建议尺寸300x300像素，PNG格式</p>
          </div>
        </div>
        <div class="qr-item">
          <div class="qr-item__label"><span class="is-required">* </span>小程序码</div>
          <el-upload
            v-model:file-list="miniFileList"
            class="qr-uploader"
            :class="{ 'is-full': miniFileList.length >= imageLimit }"
            list-type="picture-card"
            :action="uploadFileUrl"
            :headers="headers"
            accept="image/png,image/jpeg"
            :limit="imageLimit"
            :before-upload="beforeImageUpload"
            :on-success="handleMiniImageSuccess"
            :on-remove="handleMiniImageRemove"
            :on-preview="handleQrPreview"
            :on-exceed="() => ElMessage.warning(`最多上传 ${imageLimit} 张图片`)"
          >
            <div class="upload-trigger">
              <el-icon><Plus /></el-icon>
              <span class="upload-text">上传图片</span>
            </div>
          </el-upload>
          <div class="qr-item__guide">
            <div class="qr-item__guide-title">配置说明</div>
            <p>1. 二维码图片保存后自动发布至推广门户</p>
            <p>2. 同一时间仅保存一张有效图片</p>
            <p>3. 建议尺寸300x300像素，PNG格式</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 服务费用信息配置 -->
    <div class="section-block">
      <div class="section-title">
        <i class="section-title__bar"></i>
        <span class="section-title__name">服务费用信息配置</span>
      </div>
      <div class="section-sub-title">服务费收取比例</div>
      <el-form ref="feeFormRef" :model="feeAccount" :rules="feeRules" label-position="top" class="fee-form no-form-label-tooltip">
        <el-form-item label="收款比例(%)" prop="defaultFeeRate">
          <div class="fee-row">
            <el-input-number
              v-model="feeAccount.defaultFeeRate"
              :min="0"
              :max="100"
              :precision="0"
              controls-position="right"
              class="fee-row__input"
            />
            <span class="fee-row__desc">
              <el-icon><QuestionFilled /></el-icon>
              订单创建时的（订单金额x比例），预计平台服务费
            </span>
          </div>
        </el-form-item>
      </el-form>
      <div class="fee-warning">
        <el-icon><InfoFilled /></el-icon>
        单笔订单的服务费可在订单审核环节单独调整，调整需经部门经理审批通过后生效，调整记录留痕于订单审核记录
      </div>
    </div>

    <!-- 交易收款账户配置 -->
    <div class="section-block">
      <div class="section-title">
        <i class="section-title__bar"></i>
        <span class="section-title__name">交易收款账户配置</span>
        <span class="section-title__extra">
          <el-icon><QuestionFilled /></el-icon>
          买方在此账户线下转账并上传支付凭证，财务审核核对收款账户与凭证，账号变更保存后仅对新增订单生效，历史订单不受影响
        </span>
      </div>
      <el-form ref="accountFormRef" :model="feeAccount" :rules="accountRules" label-position="top" class="account-form">
        <div class="info-grid info-grid--3">
          <el-form-item label="收款户名" prop="accountName">
            <el-input v-model="feeAccount.accountName" placeholder="请输入收款户名" />
          </el-form-item>
          <el-form-item label="开户行" prop="bankName">
            <el-input v-model="feeAccount.bankName" placeholder="请输入开户银行" />
          </el-form-item>
          <el-form-item label="银行账号" prop="bankAccount">
            <el-input v-model="feeAccount.bankAccount" placeholder="请输入银行账号" />
          </el-form-item>
        </div>
      </el-form>
    </div>

    <div class="info-config__footer">
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="saveLoading" @click="handleSave">保存内容</el-button>
    </div>

    <!-- 二维码放大预览 -->
    <el-image-viewer v-if="qrPreviewVisible" :url-list="[qrPreviewUrl]" @close="qrPreviewVisible = false" />
  </div>
</template>

<script lang="ts" setup name="InfoConfig">
import { onMounted, reactive, ref } from 'vue';
import type { FormInstance, FormRules, UploadProps, UploadUserFile } from 'element-plus';
import { ElImageViewer, ElMessage } from 'element-plus';
import { InfoFilled, Plus, QuestionFilled } from '@element-plus/icons-vue';
import { globalHeaders } from '@/utils/request';
import { getWebsiteContactInfo, getWebsiteFeeAccount, saveWebsiteContactInfo, saveWebsiteFeeAccount } from '@/api/dataProperty/websiteManage';
import type { WebsiteContactInfoVO, WebsiteFeeAccountVO } from '@/api/dataProperty/websiteManage/types';

/** 门户底部信息表单 */
const contactInfo = reactive<WebsiteContactInfoVO>({
  contactEmail: '',
  contactPhone: '',
  workTime: '',
  contactAddress: '',
  officialAccountOssId: undefined,
  miniProgramOssId: undefined
});

/** 服务费与收款账户表单 */
const feeAccount = reactive<WebsiteFeeAccountVO>({
  defaultFeeRate: 0,
  accountName: '',
  bankName: '',
  bankAccount: ''
});

/** 二维码 el-upload：上传即调 /resource/oss/upload，成功回调内回填 ossId 到 contactInfo */
const wechatFileList = ref<UploadUserFile[]>([]);
const miniFileList = ref<UploadUserFile[]>([]);
const imageLimit = 1;
const uploadFileUrl = import.meta.env.VITE_APP_BASE_API + '/resource/oss/upload';
const headers = ref(globalHeaders());

const contactFormRef = ref<FormInstance>();
const feeFormRef = ref<FormInstance>();
const accountFormRef = ref<FormInstance>();
const saveLoading = ref(false);
const isLoading = ref(false);

const contactRules: FormRules = {
  contactEmail: [
    { required: true, message: '请输入联系邮箱', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
      message: '邮箱格式不正确，请输入有效的邮箱地址',
      trigger: 'blur'
    }
  ],
  contactPhone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    {
      pattern: /^(0\d{2,3}-?\d{7,8}|1[3-9]\d{9})$/,
      message: '联系电话格式不正确（手机号 11 位或固话 区号-号码，如 0351-8687094）',
      trigger: 'blur'
    }
  ],
  contactAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }]
};

const feeRules: FormRules = {
  defaultFeeRate: [{ required: true, message: '请输入收款比例', trigger: 'change' }]
};

const accountRules: FormRules = {
  accountName: [{ required: true, message: '请输入收款户名', trigger: 'blur' }],
  bankName: [{ required: true, message: '请输入开户银行', trigger: 'blur' }],
  bankAccount: [{ required: true, message: '请输入银行账号', trigger: 'blur' }]
};

/** 微信公众号二维码上传成功：同步 ossId 到 contactInfo.officialAccountOssId */
const handleWechatImageSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  const payload = res as { code?: number; msg?: string; data?: { ossId?: string | number } };
  if (payload.code !== 200) {
    ElMessage.error(payload.msg || '微信公众号二维码上传失败');
    wechatFileList.value = wechatFileList.value.filter((item) => item.uid !== uploadFile.uid);
    return;
  }
  contactInfo.officialAccountOssId = payload.data?.ossId ?? '';
};

/** 微信公众号二维码删除：清空 ossId */
const handleWechatImageRemove: UploadProps['onRemove'] = () => {
  contactInfo.officialAccountOssId = undefined;
};

/** 小程序码上传成功：同步 ossId 到 contactInfo.miniProgramOssId */
const handleMiniImageSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  const payload = res as { code?: number; msg?: string; data?: { ossId?: string | number } };
  if (payload.code !== 200) {
    ElMessage.error(payload.msg || '小程序码上传失败');
    miniFileList.value = miniFileList.value.filter((item) => item.uid !== uploadFile.uid);
    return;
  }
  contactInfo.miniProgramOssId = payload.data?.ossId ?? '';
};

/** 小程序码删除：清空 ossId */
const handleMiniImageRemove: UploadProps['onRemove'] = () => {
  contactInfo.miniProgramOssId = undefined;
};

/** 通用图片上传前校验：限制类型与大小 */
const beforeImageUpload: UploadProps['beforeUpload'] = (file) => {
  if (!file.type.startsWith('image/')) {
    ElMessage.error('二维码图片仅支持 PNG/JPG 格式');
    return false;
  }
  if (file.size / 1024 / 1024 >= 2) {
    ElMessage.error('二维码图片大小不能超过 2MB');
    return false;
  }
  return true;
};

/** 点击缩略图（悬浮放大镜）放大预览二维码 */
const qrPreviewVisible = ref(false);
const qrPreviewUrl = ref('');
const handleQrPreview: UploadProps['onPreview'] = (uploadFile) => {
  qrPreviewUrl.value = uploadFile.url ?? '';
  qrPreviewVisible.value = true;
};

/** 并行加载门户底部信息与服务费/收款账户配置 */
const loadAll = async () => {
  isLoading.value = true;
  try {
    const [contactRes, feeRes] = await Promise.all([getWebsiteContactInfo(), getWebsiteFeeAccount()]);
    // request 拦截器只剥了 axios 外层，data 仍包着后端 { code, msg, data } 信封
    const contact = (contactRes as { data?: WebsiteContactInfoVO }).data ?? (contactRes as unknown as WebsiteContactInfoVO);
    const fee = (feeRes as { data?: WebsiteFeeAccountVO }).data ?? (feeRes as unknown as WebsiteFeeAccountVO);

    Object.assign(contactInfo, {
      contactEmail: contact.contactEmail,
      contactPhone: contact.contactPhone,
      workTime: contact.workTime,
      contactAddress: contact.contactAddress,
      officialAccountOssId: contact.officialAccountOssId,
      miniProgramOssId: contact.miniProgramOssId
    });
    Object.assign(feeAccount, {
      defaultFeeRate: fee.defaultFeeRate,
      accountName: fee.accountName,
      bankName: fee.bankName,
      bankAccount: fee.bankAccount
    });
    // 把接口返回的远程地址回填到 el-upload 的 file-list，回显已上传的二维码
    wechatFileList.value = contact.officialAccountOssIdFileUrl
      ? [{ name: '微信公众号二维码', url: contact.officialAccountOssIdFileUrl, status: 'success', uid: -1 }]
      : [];
    miniFileList.value = contact.miniProgramOssIdFileUrl
      ? [{ name: '小程序码', url: contact.miniProgramOssIdFileUrl, status: 'success', uid: -2 }]
      : [];
  } catch (error) {
    console.error('[InfoConfig] 加载信息配置失败:', error);
    ElMessage.error('信息配置加载失败');
  } finally {
    isLoading.value = false;
  }
};

/** 取消：清空本地草稿并重新拉取接口数据 */
const handleCancel = () => {
  ElMessage.info('已取消本次编辑');
  loadAll();
};

onMounted(() => {
  loadAll();
});

/** 保存：先校验二维码必填，再校验表单字段，最后并行保存 */
const handleSave = async () => {
  // 二维码为必填：微信公众号二维码 + 小程序码必须都已上传成功（el-upload 已在成功回调里回填 ossId）
  const missingQr: string[] = [];
  if (contactInfo.officialAccountOssId == null || contactInfo.officialAccountOssId === '') {
    missingQr.push('微信公众号二维码');
  }
  if (contactInfo.miniProgramOssId == null || contactInfo.miniProgramOssId === '') {
    missingQr.push('小程序码');
  }
  if (missingQr.length > 0) {
    const list = missingQr.length === 2 ? `${missingQr[0]}与${missingQr[1]}` : missingQr.join('、');
    ElMessage.warning(`请上传${list}`);
    return;
  }

  await Promise.all([contactFormRef.value?.validate(), feeFormRef.value?.validate(), accountFormRef.value?.validate()]);
  saveLoading.value = true;
  try {
    await Promise.all([saveWebsiteContactInfo(contactInfo), saveWebsiteFeeAccount(feeAccount)]);
    ElMessage.success('保存成功，配置已同步发布至对应门户页面');
  } catch {
    ElMessage.error('保存失败');
  } finally {
    saveLoading.value = false;
  }
};
</script>

<style lang="scss" scoped>
.info-config {
  padding-top: 4px;
}

.section-block {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  margin-bottom: 20px;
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
    font-weight: normal;

    .el-icon {
      color: #8a8a8a;
    }
  }
}

.section-sub-title {
  margin-bottom: 12px;
  color: #333333;
  font-size: 18px;
  font-weight: 600;
}

.info-grid {
  display: grid;
  column-gap: 32px;
  row-gap: 18px;

  &--3 {
    grid-template-columns: repeat(3, 1fr);
  }

  .contact-form & > .el-form-item.is-full,
  & > .is-full {
    grid-column: 1 / -1;
  }

  @media (max-width: 1200px) {
    &--3 {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 768px) {
    &--3 {
      grid-template-columns: 1fr;
    }
  }
}

.is-required {
  color: var(--el-color-danger);
}

.qr-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.qr-item {
  display: flex;
  align-items: flex-start;
  gap: 16px;

  &__label {
    flex-shrink: 0;
    width: 120px;
    /* 与右侧「配置说明」标题同行顶部对齐（行高与 guide-title 一致，保证基线对齐） */
    padding-top: 2px;
    color: #262626;
    font-size: 14px;
    line-height: 18px;
    text-align: right;
  }

  &__guide {
    padding-top: 2px;

    &-title {
      margin-bottom: 4px;
      color: #303133;
      font-size: 13px;
      font-weight: 600;
    }

    p {
      margin: 2px 0;
      color: #909399;
      font-size: 12px;
      line-height: 18px;
    }
  }
}

/** 二维码 el-upload：参考 NewsDialog 视 */
.qr-uploader {
  :deep(.el-upload--picture-card) {
    width: 84px;
    height: 84px;
    margin: 0;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    background: #f7f8fa;
  }

  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    width: 84px;
    height: 84px;
    margin: 0;
    border-radius: 4px;
  }

  &.is-full :deep(.el-upload--picture-card) {
    display: none;
  }
}

.upload-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
  color: #909399;

  .el-icon {
    font-size: 18px;
  }

  .upload-text {
    font-size: 12px;
    line-height: 1;
    color: #909399;
  }
}

.fee-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;

  &__label {
    color: #606266;
    font-size: 13px;
  }

  &__input {
    width: 220px;
  }

  &__desc {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: #999999;
    font-size: 14px;

    .el-icon {
      color: #8a8a8a;
    }
  }
}

.fee-warning {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 8px 20px;
  border-radius: 4px;
  background: rgba(59, 217, 44, 0.08);
  color: #262626;
  font-size: 14px;
  line-height: 18px;
  white-space: nowrap;

  .el-icon {
    color: #177fff;
    flex-shrink: 0;
  }
}

.account-form {
  width: 100%;
}

.info-config__footer {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding-top: 4px;
}
</style>
