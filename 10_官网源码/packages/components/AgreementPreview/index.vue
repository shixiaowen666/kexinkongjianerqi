<!--
  标题：      AgreementPreview/index.vue
  功能：      用户服务协议弹窗预览（docx / pdf）
  说明：      文件来源支持两种：默认 public 静态协议文件；或接口动态返回的协议文件（ossId / fileUrl / fileName）。
              docx 用 docx-preview 渲染，pdf 用 iframe 内嵌，其余格式提示新窗口打开；
              接口返回的绝对地址统一改写为当前应用同源地址（走本地代理 / 生产同源），避免跨域导致预览失败；
              拉取二进制时优先走同源预览地址，其次 ossId 同源下载地址；
              底部「我也阅读并同意」关闭弹窗
  当前版本：   1.2
  开发信息：   Created by 郭旭东 2026-09-16
  修改记录：
  修改人：        郭旭东
    -  2026-09-16：初版（官网本地）
    -  2026-09-16：迁入 @trustspace/components，各应用登录页统一使用
              CodeBuddy - 2026-09-22：支持接口动态协议文件（ossId / fileUrl / fileName），新增 PDF 内嵌预览
              CodeBuddy - 2026-09-23：接口返回的绝对地址改写为同源地址（ossIdFileUrl 直连跨域导致协议预览失败）
  -->
<template>
  <el-dialog
    v-model="visible"
    title="用户服务协议"
    width="900px"
    :close-on-click-modal="false"
    destroy-on-close
    @closed="handleClosed"
  >
    <div v-loading="loading" class="agreement-preview">
      <div v-if="error" class="agreement-preview__error">
        <p>{{ error }}</p>
        <el-button v-if="downloadUrl" type="primary" link @click="openInNewTab">新窗口打开</el-button>
      </div>
      <iframe v-else-if="iframeUrl" class="agreement-preview__iframe" :src="iframeUrl" title="协议预览" />
      <div v-else ref="docxContainerRef" class="agreement-preview__body"></div>
    </div>
    <template #footer>
      <div class="agreement-preview__footer">
        <el-button type="primary" @click="visible = false">我已阅读并同意</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { renderAsync } from 'docx-preview'

interface Props {
  /** 弹窗显隐 */
  modelValue?: boolean
  /** 协议文件 URL（public 静态资源，或接口返回的 OSS 预览地址） */
  fileUrl?: string
  /** 文件名（用于识别预览方式，如 用户服务协议.pdf） */
  fileName?: string
  /** OSS 文件 ID：优先按同源鉴权下载地址拉取，避免直连预览地址跨域 */
  ossId?: string | number
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  fileUrl: '/可信数据空间交易协议.docx',
  fileName: '可信数据空间交易协议.docx',
  ossId: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val)
})

const loading = ref(false)
const error = ref('')
const iframeUrl = ref('')
const docxContainerRef = ref<HTMLElement | null>(null)

/** 取文件后缀（自动剔除 query） */
const getSuffix = (url?: string): string => {
  if (!url) return ''
  const segment = url.split('?')[0].split('/').pop() || ''
  const matched = segment.match(/\.([a-zA-Z0-9]+)$/)
  return matched ? matched[1].toLowerCase() : ''
}

/** 接口返回的预览地址常无真实后缀，优先用 fileName 识别 */
const suffix = computed(() => getSuffix(props.fileName) || getSuffix(props.fileUrl))

/**
 * 把接口返回的文件地址改写为当前应用同源地址
 * 后端 ossIdFileUrl 常为绝对地址（如 http://ip:port/prod-api/resource/oss/preview/{ossId}），
 * 直连会因跨域被浏览器拦截（本地开发地址与后端域名不同源），这里换成当前应用的接口前缀：
 * 开发环境走 vite 代理，生产环境与前端同源，均不会再触发跨域
 */
const toSameOriginUrl = (url: string): string => {
  if (!url) return ''
  const path = url.replace(/^https?:\/\/[^/]+/i, '')
  const resourceIndex = path.indexOf('/resource/')
  // 非 OSS 资源地址（public 静态资源 / 第三方存储）保持原样
  if (resourceIndex === -1) return url
  const baseApi = (import.meta.env.VITE_APP_BASE_API as string) || ''
  return `${baseApi}${path.slice(resourceIndex)}`
}

/** 同源化后的协议文件地址（保留接口返回的原始路径，仅替换部署前缀） */
const sameOriginFileUrl = computed(() => toSameOriginUrl(props.fileUrl))

/** OSS 同源鉴权下载地址（接口返回的是绝对地址，直接请求易跨域） */
const ossDownloadUrl = computed(() => {
  if (props.ossId === '' || props.ossId == null) return ''
  const baseApi = (import.meta.env.VITE_APP_BASE_API as string) || ''
  return `${baseApi}/resource/oss/download/${props.ossId}`
})

/** 可供打开 / 下载的地址：同源化的接口预览地址优先，其次 OSS 同源下载地址 */
const downloadUrl = computed(() => sameOriginFileUrl.value || ossDownloadUrl.value)

/** 拉取二进制的候选数据源：同源预览地址 → OSS 同源下载 → 接口原始地址兜底 */
const previewSources = computed(() => Array.from(new Set([sameOriginFileUrl.value, ossDownloadUrl.value, props.fileUrl].filter(Boolean))))

const isPdf = computed(() => suffix.value === 'pdf')

const openInNewTab = () => {
  if (downloadUrl.value) {
    window.open(downloadUrl.value, '_blank', 'noopener,noreferrer')
  }
}

/** 关闭时清空容器，避免残留 DOM */
const handleClosed = () => {
  error.value = ''
  iframeUrl.value = ''
  if (docxContainerRef.value) {
    docxContainerRef.value.innerHTML = ''
  }
}

/** 依次尝试候选数据源，返回首个成功读取的二进制 */
const fetchPreviewBuffer = async (): Promise<ArrayBuffer> => {
  let lastError: unknown
  for (const url of previewSources.value) {
    try {
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`加载失败（${res.status}）`)
      }
      const buffer = await res.arrayBuffer()
      // 后端 / 网关异常时可能仍返回 200 的 JSON 错误体或 HTML 页面，此处拦截并继续尝试下一个数据源
      const firstByte = buffer.byteLength > 0 ? new Uint8Array(buffer.slice(0, 1))[0] : -1
      if (firstByte === 0x7b || firstByte === 0x3c) {
        throw new Error('接口返回的不是文件内容')
      }
      return buffer
    } catch (err) {
      lastError = err
    }
  }
  throw lastError instanceof Error ? lastError : new Error('暂无可预览的文件')
}

/**
 * 加载并渲染协议：
 * - pdf：直接内嵌 iframe（不依赖跨域请求）
 * - 其余：拉取二进制后用 docx-preview 渲染
 */
const loadPreview = async () => {
  loading.value = true
  error.value = ''
  iframeUrl.value = ''
  const container = docxContainerRef.value
  if (container) {
    container.innerHTML = ''
  }

  try {
    if (isPdf.value) {
      if (!downloadUrl.value) {
        throw new Error('暂无可预览的文件')
      }
      iframeUrl.value = downloadUrl.value
      return
    }

    const buffer = await fetchPreviewBuffer()
    await nextTick()
    const target = docxContainerRef.value
    if (!target) {
      throw new Error('预览容器未就绪')
    }
    target.innerHTML = ''
    await renderAsync(buffer, target, undefined, {
      className: 'docx-preview-body',
      inWrapper: true,
      ignoreWidth: false,
      breakPages: true
    })
  } catch (err) {
    console.error('协议预览失败：', err)
    error.value = '协议加载失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.modelValue,
  open => {
    if (open) {
      void loadPreview()
    }
  }
)
</script>

<style scoped lang="scss">
.agreement-preview {
  min-height: 360px;
  max-height: 70vh;
  overflow: auto;
  background: #fff;

  &__error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 280px;
    color: var(--el-text-color-secondary);
  }

  &__iframe {
    display: block;
    width: 100%;
    height: 62vh;
    min-height: 360px;
    border: 0;
    background: #fff;
  }

  &__body {
    padding: 8px 12px;
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
  }

  :deep(.docx-preview-body) {
    background: #fff;
  }
}
</style>
