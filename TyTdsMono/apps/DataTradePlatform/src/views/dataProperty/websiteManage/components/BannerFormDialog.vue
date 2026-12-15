<!--
  标题：      新增/编辑 Banner 弹窗
  功能：      Banner 图片上传、名称、展示排序与启停设置
  说明：      图片上传为拖拽区 + 图片预览形式，走 /resource/oss/upload 并保存 ossId
  当前版本：  1.5
  创建信息：  Created by CodeBuddy on 2026-09-20
  修改记录：  CodeBuddy - 2026-09-20：按新视觉稿调整为左标签布局与浅色上传区
             CodeBuddy - 2026-09-21：对接 /dataTradeWebsite/banners 真实字段（bannerId/bannerType/bannerName/sortNum/status）
             CodeBuddy - 2026-09-21：图片上传改为拖拽区 + 预览图形式（参考 BannerEditDialog）
             CodeBuddy - 2026-09-21：改为依据 bannerId 自动区分新增/编辑，去掉外部 mode 入参
             -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑Banner' : '新增Banner'"
    width="680px"
    append-to-body
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <el-form ref="formRef" class="banner-form no-form-label-tooltip" :model="form" :rules="rules" label-width="140px">
      <el-form-item label="Banner图片：" prop="imgUrl">
        <el-upload
          class="banner-upload"
          :class="{ 'is-preview': !!form.imgUrl }"
          action="#"
          drag
          :auto-upload="false"
          :show-file-list="false"
          :on-change="handleBannerChange"
          accept=".jpg,.jpeg,.png"
        >
          <img v-if="form.imgUrl" :src="previewUrl" alt="Banner图片" class="banner-upload__preview" />
          <template v-else>
            <div class="banner-upload__drag-content">
              <img src="@/assets/images/upload-folder.png" class="banner-upload__icon" />
              <div class="banner-upload__text">点击或将文件拖拽到这里上传</div>
              <div class="banner-upload__tip">只能上传jpg/png/jpeg文件,且不超过5MB</div>
            </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="Banner名称：" prop="name">
        <el-input v-model="form.name" placeholder="请输入Banner名称" maxlength="50" />
      </el-form-item>
      <el-form-item label="展示排序：" prop="sort">
        <el-input-number v-model="form.sort" :min="1" :max="999" controls-position="right" class="banner-sort-input" />
        <div class="banner-form-tip">数字越小越靠前</div>
      </el-form-item>
      <el-form-item :label="isEdit ? '保存后立即启用：' : '新增后立即启用：'">
        <el-switch v-model="form.enabled" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" plain @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确认</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="BannerFormDialog">
import { computed, reactive, ref } from 'vue';
import type { FormInstance, FormRules, UploadFile } from 'element-plus';
import { ElMessage } from 'element-plus';
import type { BannerTypeValue, BannerVO } from '@/api/dataProperty/websiteManage/types';
import { addWebsiteBanner } from '@/api/dataProperty/websiteManage';
import { uploadFile } from '@/api/common/upload';

/** 弹窗内部表单字段，与后端 /banners/save 入参解耦 */
interface DialogForm {
  /** Banner 主键：有值即编辑态，为空即新增态 */
  bannerId?: string;
  /** 场景：1-首页 2-特色专区 3-新闻中心 4-公示大厅 */
  bannerType: BannerTypeValue;
  name: string;
  sort: number;
  enabled: boolean;
  /** OSS 文件 ID，图片上传成功后填充 */
  ossId?: number | string;
  /** 图片访问地址：编辑回显用 ossIdFileUrl，新上传用 OSS 返回 url */
  imgUrl?: string;
}

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();

const initForm = (): DialogForm => ({
  bannerId: undefined,
  bannerType: 1,
  name: '',
  sort: 1,
  enabled: true,
  ossId: undefined,
  imgUrl: undefined
});

const form = reactive<DialogForm>(initForm());

/** 是否编辑态：以 bannerId 是否存在为准 */
const isEdit = computed(() => Boolean(form.bannerId));

/** 新上传图片的预览地址（优先于回显地址展示） */
const previewImageUrl = ref('');

/** 图片预览地址：新上传 > 编辑回显（ossIdFileUrl） */
const previewUrl = computed(() => previewImageUrl.value || form.imgUrl || '');

const rules: FormRules = {
  imgUrl: [{ required: true, message: '请上传 Banner 图片', trigger: 'change' }],
  name: [{ required: true, message: '请输入 Banner 名称', trigger: 'blur' }],
  sort: [{ required: true, message: '请输入展示排序', trigger: 'blur' }]
};

/**
 * 打开弹窗：依据 bannerId 区分新增/编辑
 * @param bannerType 当前场景：1-首页 2-特色专区 3-新闻中心 4-公示大厅
 * @param row 编辑目标数据；不传或缺少 bannerId 时按新增处理
 */
const open = (bannerType: BannerTypeValue, row?: BannerVO) => {
  previewImageUrl.value = '';
  Object.assign(form, initForm(), {
    bannerType,
    ...(row?.bannerId
      ? {
          bannerId: row.bannerId,
          name: row.bannerName,
          sort: row.sortNum,
          enabled: row.status === 1,
          ossId: row.ossId,
          imgUrl: row.ossIdFileUrl
        }
      : {})
  });
  visible.value = true;
};

const handleClosed = () => {
  formRef.value?.resetFields();
  Object.assign(form, initForm());
};

/** 图片选择后校验格式/大小并上传至 OSS，成功后记录 ossId 与预览地址 */
const handleBannerChange = async (rawFile: UploadFile) => {
  const file = rawFile.raw;
  if (!file) return;

  const isValidType = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
  if (!isValidType) {
    ElMessage.error('Banner图片只支持 jpg/png/jpeg 格式');
    return;
  }
  if (file.size / 1024 / 1024 >= 5) {
    ElMessage.error('Banner图片大小不能超过 5MB');
    return;
  }

  try {
    const data = await uploadFile(file);
    form.ossId = data.ossId;
    form.imgUrl = data.url;
    previewImageUrl.value = data.url;
    formRef.value?.validateField('imgUrl');
  } catch (error) {
    console.error('[BannerFormDialog] Banner 图片上传失败:', error);
    ElMessage.error('图片上传失败');
  }
};

const handleSubmit = async () => {
  await formRef.value?.validate();
  submitLoading.value = true;
  try {
    await addWebsiteBanner({
      ...(form.bannerId ? { bannerId: form.bannerId } : {}),
      bannerType: form.bannerType,
      ossId: form.ossId,
      bannerName: form.name,
      sortNum: form.sort,
      status: form.enabled ? 1 : 0
    });
    ElMessage.success(isEdit.value ? '编辑成功' : '新增成功');
    emit('success');
    visible.value = false;
  } catch (error) {
    console.error(`[BannerFormDialog] ${isEdit.value ? '编辑' : '新增'} Banner 失败:`, error);
    ElMessage.error(`${isEdit.value ? '编辑' : '新增'} Banner 失败`);
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.banner-upload {
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 162px;
    border: 1px dashed #d8d8d8;
    border-radius: 8px;
    background-color: #fafafa;
  }

  :deep(.el-upload-dragger:hover) {
    border-color: var(--el-color-primary);
    background-color: color-mix(in srgb, var(--el-color-primary) 5%, transparent);
  }

  &__drag-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  &__icon {
    width: 48px;
    height: 48px;
    margin-bottom: 12px;
    object-fit: contain;
  }

  &__text {
    color: #111;
    font-size: 16px;
    line-height: 22px;
  }

  &__tip {
    margin-top: 8px;
    color: #999;
    font-size: 12px;
    line-height: 1.4;
  }

  &__preview {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 8px;
  }

  // 预览态：拖拽区高度由图片自适应撑开
  &.is-preview {
    :deep(.el-upload-dragger) {
      height: auto;
      padding: 0;
    }

    .banner-upload__preview {
      display: block;
      width: 100%;
      height: auto;
      object-fit: contain;
      border-radius: 8px;
    }
  }
}

.banner-sort-input {
  width: 180px;
}

.banner-form-tip {
  width: 100%;
  margin-top: 2px;
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
</style>
