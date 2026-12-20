<template>
  <div>
    <!-- 图片上传（隐藏触发） -->
    <el-upload
      v-if="type === 'url'"
      :action="upload.url"
      accept="image/jpeg,image/jpg,image/png,image/svg+xml,image/gif,image/webp"
      :before-upload="handleBeforeImageUpload"
      :on-success="handleImageUploadSuccess"
      :on-error="handleUploadError"
      class="editor-media-uploader"
      name="file"
      :show-file-list="false"
      :headers="upload.headers"
    >
      <i ref="imageUploadRef"></i>
    </el-upload>

    <!-- 视频上传（隐藏触发） -->
    <el-upload
      v-if="type === 'url'"
      :action="upload.url"
      accept="video/mp4,video/webm,video/ogg,video/quicktime"
      :before-upload="handleBeforeVideoUpload"
      :on-success="handleVideoUploadSuccess"
      :on-error="handleUploadError"
      class="editor-media-uploader"
      name="file"
      :show-file-list="false"
      :headers="upload.headers"
    >
      <i ref="videoUploadRef"></i>
    </el-upload>
  </div>
  <div class="editor" :class="{ 'is-readonly': readOnly }">
    <quill-editor
      ref="quillEditorRef"
      v-model:content="content"
      content-type="html"
      :options="options"
      :style="styles"
      @ready="handleEditorReady"
      @text-change="() => emit('update:modelValue', content)"
    />
  </div>
</template>

<script setup lang="ts">
import '@vueup/vue-quill/dist/vue-quill.snow.css';

import { QuillEditor, Quill } from '@vueup/vue-quill';
import { propTypes } from '@/utils/propTypes';
import { globalHeaders } from '@/utils/request';

const emit = defineEmits(['update:modelValue']);

const props = defineProps({
  /* 编辑器的内容 */
  modelValue: propTypes.string,
  /* 高度 */
  height: propTypes.number.def(400),
  /* 最小高度 */
  minHeight: propTypes.number.def(400),
  /* 只读 */
  readOnly: propTypes.bool.def(false),
  /* 图片上传大小限制(MB) */
  fileSize: propTypes.number.def(5),
  /* 视频上传大小限制(MB) */
  videoSize: propTypes.number.def(50),
  /* 类型（base64格式、url格式） */
  type: propTypes.string.def('url')
});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const MIN_MEDIA_WIDTH = 40;

const applyMediaBaseStyle = (node: HTMLElement) => {
  node.style.maxWidth = '100%';
  node.style.height = node.style.height || 'auto';
  node.style.display = 'block';
  node.removeAttribute('width');
  node.removeAttribute('height');
};

/** 可拖拽改尺寸的图片 blot */
const BaseImage = Quill.import('formats/image') as any;
class ResizableImageBlot extends BaseImage {
  static create(value: string) {
    const node = super.create(value) as HTMLImageElement;
    applyMediaBaseStyle(node);
    return node;
  }

  static formats(node: HTMLImageElement) {
    const formats: Record<string, string> = {};
    if (node.style.width) formats.width = node.style.width;
    if (node.style.height && node.style.height !== 'auto') formats.height = node.style.height;
    return formats;
  }

  format(name: string, value: string | boolean) {
    if (name === 'width') {
      this.domNode.style.width = value === false ? '' : String(value || '');
      applyMediaBaseStyle(this.domNode);
    } else if (name === 'height') {
      this.domNode.style.height = value === false || !value ? 'auto' : String(value);
      applyMediaBaseStyle(this.domNode);
    } else {
      super.format(name, value);
    }
  }
}
Quill.register(ResizableImageBlot, true);

/** 本地视频 blot：HTML5 video，支持宽高 */
const BlockEmbed = Quill.import('blots/block/embed') as any;
class LocalVideoBlot extends BlockEmbed {
  static blotName = 'video';
  static tagName = 'video';
  static className = 'ql-video';

  static create(value: string) {
    const node = super.create(value) as HTMLVideoElement;
    node.setAttribute('controls', 'controls');
    node.setAttribute('preload', 'metadata');
    node.setAttribute('src', value);
    applyMediaBaseStyle(node);
    return node;
  }

  static value(node: HTMLVideoElement) {
    return node.getAttribute('src');
  }

  static formats(node: HTMLVideoElement) {
    const formats: Record<string, string> = {};
    if (node.style.width) formats.width = node.style.width;
    if (node.style.height && node.style.height !== 'auto') formats.height = node.style.height;
    return formats;
  }

  format(name: string, value: string | boolean) {
    if (name === 'width') {
      this.domNode.style.width = value === false ? '' : String(value || '');
      applyMediaBaseStyle(this.domNode);
    } else if (name === 'height') {
      this.domNode.style.height = value === false || !value ? 'auto' : String(value);
      applyMediaBaseStyle(this.domNode);
    } else {
      super.format(name, value);
    }
  }
}
Quill.register(LocalVideoBlot, true);

const upload = reactive<UploadOption>({
  headers: globalHeaders(),
  url: import.meta.env.VITE_APP_BASE_API + '/resource/oss/upload'
});
const quillEditorRef = ref();
const imageUploadRef = ref<HTMLDivElement>();
const videoUploadRef = ref<HTMLDivElement>();

/** 拖拽缩放状态 */
let resizeOverlay: HTMLDivElement | null = null;
let resizeDisplay: HTMLDivElement | null = null;
let activeMedia: HTMLElement | null = null;
let resizeCleanup: (() => void) | null = null;
let dragging = false;

const options = computed(() => ({
  theme: 'snow',
  bounds: document.body,
  debug: 'warn',
  modules: {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'],
        ['blockquote', 'code-block'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ indent: '-1' }, { indent: '+1' }],
        [{ size: ['small', false, 'large', 'huge'] }],
        [{ header: [1, 2, 3, 4, 5, 6, false] }],
        [{ color: [] }, { background: [] }],
        [{ align: [] }],
        ['clean'],
        ['image', 'video']
      ],
      handlers: {
        image: (value: boolean) => {
          if (value) {
            imageUploadRef.value?.click();
          } else {
            Quill.format('image', true);
          }
        },
        video: (value: boolean) => {
          if (value) {
            videoUploadRef.value?.click();
          } else {
            Quill.format('video', true);
          }
        }
      }
    }
  },
  placeholder: props.readOnly ? '' : '请输入内容',
  readOnly: props.readOnly
}));

const styles = computed(() => {
  const style: any = {};
  if (props.minHeight) {
    style.minHeight = `${props.minHeight}px`;
  }
  if (props.height) {
    style.height = `${props.height}px`;
  }
  return style;
});

const content = ref('');

const hasEditorContent = (value?: string) => {
  const html = value ?? '';
  return (
    html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim().length > 0
  );
};

const syncBlankState = () => {
  nextTick(() => {
    const quill = quillEditorRef.value?.getQuill?.();
    if (!quill) return;
    const hasContent = hasEditorContent(props.modelValue) || !!quill.getText().trim();
    quill.root.classList.toggle('ql-blank', !hasContent);
  });
};

const applyReadOnlyState = () => {
  const quill = quillEditorRef.value?.getQuill?.();
  if (!quill) return;
  quill.enable(!props.readOnly);
};

const syncContentFromEditor = () => {
  const quill = toRaw(quillEditorRef.value)?.getQuill?.();
  if (!quill) return;
  content.value = quill.root.innerHTML;
  emit('update:modelValue', content.value);
};

const clearResizeOverlay = () => {
  resizeCleanup?.();
  resizeCleanup = null;
  resizeOverlay?.remove();
  resizeOverlay = null;
  resizeDisplay = null;
  activeMedia = null;
  dragging = false;
};

const getOverlayHost = () => {
  const quill = quillEditorRef.value?.getQuill?.();
  // 挂到 ql-container（ql-editor 的父级），既不被 Quill 清掉，也不超出编辑区
  return (quill?.root?.parentElement as HTMLElement | null) || null;
};

const updateOverlayPosition = () => {
  if (!resizeOverlay || !activeMedia) return;
  const host = getOverlayHost();
  if (!host) return;
  const mediaRect = activeMedia.getBoundingClientRect();
  const hostRect = host.getBoundingClientRect();
  resizeOverlay.style.left = `${mediaRect.left - hostRect.left}px`;
  resizeOverlay.style.top = `${mediaRect.top - hostRect.top}px`;
  resizeOverlay.style.width = `${Math.max(mediaRect.width, 1)}px`;
  resizeOverlay.style.height = `${Math.max(mediaRect.height, 1)}px`;
  if (resizeDisplay) {
    resizeDisplay.textContent = `${Math.round(mediaRect.width)} × ${Math.round(mediaRect.height)}`;
  }
};

const applyMediaWidth = (el: HTMLElement, width: number) => {
  const editorRoot = quillEditorRef.value?.getQuill?.()?.root as HTMLElement | undefined;
  const maxWidth = editorRoot ? editorRoot.clientWidth - 16 : width;
  const nextWidth = Math.max(MIN_MEDIA_WIDTH, Math.min(width, maxWidth));
  el.style.width = `${Math.round(nextWidth)}px`;
  el.style.height = 'auto';
  el.style.maxWidth = '100%';
  const blot = Quill.find(el) as any;
  blot?.format?.('width', `${Math.round(nextWidth)}px`);
  blot?.format?.('height', false);
};

const startDragResize = (event: PointerEvent, handle: string) => {
  if (!activeMedia || props.readOnly) return;
  event.preventDefault();
  event.stopPropagation();
  dragging = true;

  const startX = event.clientX;
  const startWidth = activeMedia.getBoundingClientRect().width;
  const isLeft = handle.includes('l');

  const onMove = (e: PointerEvent) => {
    if (!activeMedia) return;
    const delta = e.clientX - startX;
    const nextWidth = isLeft ? startWidth - delta : startWidth + delta;
    applyMediaWidth(activeMedia, nextWidth);
    updateOverlayPosition();
  };

  const onUp = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    dragging = false;
    syncContentFromEditor();
    updateOverlayPosition();
  };

  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
};

const showResizeOverlay = (media: HTMLElement) => {
  if (props.readOnly) return;
  const host = getOverlayHost();
  if (!host) return;

  clearResizeOverlay();
  activeMedia = media;

  const overlay = document.createElement('div');
  overlay.className = 'ql-media-resize-overlay';

  const display = document.createElement('div');
  display.className = 'ql-media-resize-size';
  overlay.appendChild(display);
  resizeDisplay = display;

  (['nw', 'ne', 'sw', 'se'] as const).forEach((pos) => {
    const handle = document.createElement('span');
    handle.className = `ql-media-resize-handle ql-media-resize-handle--${pos}`;
    handle.addEventListener('pointerdown', (e) => startDragResize(e, pos));
    overlay.appendChild(handle);
  });

  host.appendChild(overlay);
  resizeOverlay = overlay;
  updateOverlayPosition();

  const onMediaLoad = () => updateOverlayPosition();
  if (media.tagName === 'IMG' && !(media as HTMLImageElement).complete) {
    media.addEventListener('load', onMediaLoad);
  }
  if (media.tagName === 'VIDEO') {
    media.addEventListener('loadedmetadata', onMediaLoad);
  }

  const onScrollOrResize = () => updateOverlayPosition();
  const quillRoot = quillEditorRef.value?.getQuill?.()?.root as HTMLElement | undefined;
  quillRoot?.addEventListener('scroll', onScrollOrResize);
  host.addEventListener('scroll', onScrollOrResize);
  window.addEventListener('resize', onScrollOrResize);

  const onDocPointerDown = (e: PointerEvent) => {
    if (dragging) return;
    const target = e.target as Node | null;
    if (!target) return;
    if (overlay.contains(target) || activeMedia === target || activeMedia?.contains(target)) return;
    clearResizeOverlay();
  };
  const timer = window.setTimeout(() => {
    document.addEventListener('pointerdown', onDocPointerDown, true);
  }, 0);

  resizeCleanup = () => {
    window.clearTimeout(timer);
    media.removeEventListener('load', onMediaLoad);
    media.removeEventListener('loadedmetadata', onMediaLoad);
    quillRoot?.removeEventListener('scroll', onScrollOrResize);
    host.removeEventListener('scroll', onScrollOrResize);
    window.removeEventListener('resize', onScrollOrResize);
    document.removeEventListener('pointerdown', onDocPointerDown, true);
  };
};

const bindMediaResize = () => {
  const quill = quillEditorRef.value?.getQuill?.();
  if (!quill) return;
  const root = quill.root as HTMLElement;

  // 用 mousedown 更稳：部分环境下 click 会被 Quill 选区逻辑吞掉
  root.addEventListener(
    'mousedown',
    (event: MouseEvent) => {
      if (props.readOnly || dragging) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'IMG' || target.tagName === 'VIDEO') {
        showResizeOverlay(target);
      }
    },
    true
  );

  quill.on('text-change', () => {
    if (activeMedia && !root.contains(activeMedia)) {
      clearResizeOverlay();
    } else if (activeMedia) {
      nextTick(() => updateOverlayPosition());
    }
  });
};

const registerClipboardMatchers = () => {
  const quill = quillEditorRef.value?.getQuill?.();
  if (!quill) return;
  const Delta = Quill.import('delta');

  const buildMediaDelta = (node: HTMLElement, blotName: 'image' | 'video') => {
    const url = blotName === 'image' ? (node as HTMLImageElement).getAttribute('src') || '' : (node as HTMLVideoElement).getAttribute('src') || '';
    const attributes: Record<string, string> = {};
    if (node.style.width) attributes.width = node.style.width;
    if (node.style.height && node.style.height !== 'auto') attributes.height = node.style.height;
    return new Delta().insert({ [blotName]: url }, attributes);
  };

  quill.clipboard.addMatcher('IMG', (node: HTMLElement) => buildMediaDelta(node, 'image'));
  quill.clipboard.addMatcher('VIDEO', (node: HTMLElement) => buildMediaDelta(node, 'video'));
};

const handleEditorReady = () => {
  registerClipboardMatchers();
  const quill = quillEditorRef.value?.getQuill?.();
  if (quill && props.modelValue) {
    quill.clipboard.dangerouslyPasteHTML(props.modelValue);
    content.value = quill.root.innerHTML;
  }
  applyReadOnlyState();
  syncBlankState();
  bindMediaResize();
};

watch(
  () => props.modelValue,
  (v: string) => {
    if (v !== content.value) {
      content.value = v || '<p></p>';
    }
    syncBlankState();
  },
  { immediate: true }
);

watch(
  () => props.readOnly,
  () => {
    applyReadOnlyState();
    syncBlankState();
    if (props.readOnly) clearResizeOverlay();
  }
);

watch(content, syncBlankState);

onBeforeUnmount(() => {
  clearResizeOverlay();
});

/** 在光标处插入媒体 */
const insertMedia = (type: 'image' | 'video', url: string) => {
  const quill = toRaw(quillEditorRef.value).getQuill();
  const range = quill.getSelection(true);
  const index = range?.index ?? quill.getLength();
  quill.insertEmbed(index, type, url, 'user');
  quill.setSelection(index + 1);
  nextTick(() => {
    const blot = quill.getLeaf(index)?.[0] as any;
    const el = blot?.domNode as HTMLElement | undefined;
    if (el) showResizeOverlay(el);
  });
};

const handleImageUploadSuccess = (res: any) => {
  if (res.code === 200) {
    // 二期代理上传返回 url/fileName/ossId；兼容一期返回 previewUrl
    insertMedia('image', res.data.previewUrl || res.data.url);
    proxy?.$modal.closeLoading();
  } else {
    proxy?.$modal.msgError('图片插入失败');
    proxy?.$modal.closeLoading();
  }
};

const handleVideoUploadSuccess = (res: any) => {
  if (res.code === 200) {
    // 二期代理上传返回 url/fileName/ossId；兼容一期返回 previewUrl
    insertMedia('video', res.data.previewUrl || res.data.url);
    proxy?.$modal.closeLoading();
  } else {
    proxy?.$modal.msgError('视频插入失败');
    proxy?.$modal.closeLoading();
  }
};

const handleBeforeImageUpload = (file: any) => {
  const allowTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/gif', 'image/webp'];
  if (!allowTypes.includes(file.type)) {
    proxy?.$modal.msgError('图片格式错误，仅支持 jpg/png/svg/gif/webp');
    return false;
  }
  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      proxy?.$modal.msgError(`图片大小不能超过 ${props.fileSize} MB!`);
      return false;
    }
  }
  proxy?.$modal.loading('正在上传图片，请稍候...');
  return true;
};

const handleBeforeVideoUpload = (file: any) => {
  const allowTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
  const name = String(file.name || '').toLowerCase();
  const allowExt = ['.mp4', '.webm', '.ogg', '.mov'].some((ext) => name.endsWith(ext));
  if (!allowTypes.includes(file.type) && !allowExt) {
    proxy?.$modal.msgError('视频格式错误，仅支持 mp4/webm/ogg/mov');
    return false;
  }
  if (props.videoSize) {
    const isLt = file.size / 1024 / 1024 < props.videoSize;
    if (!isLt) {
      proxy?.$modal.msgError(`视频大小不能超过 ${props.videoSize} MB!`);
      return false;
    }
  }
  proxy?.$modal.loading('正在上传视频，请稍候...');
  return true;
};

const handleUploadError = () => {
  proxy?.$modal.closeLoading();
  proxy?.$modal.msgError('上传文件失败');
};
</script>

<style>
.editor-media-uploader {
  display: none;
}
.editor,
.ql-toolbar {
  white-space: pre-wrap !important;
  line-height: normal !important;
}
.editor.is-readonly .ql-editor::before {
  content: none !important;
}
.editor {
  position: relative;
}
.editor .ql-container {
  position: relative;
  overflow: hidden;
}
.editor .ql-editor img,
.editor .ql-editor video.ql-video {
  max-width: 100%;
  height: auto;
  margin: 8px 0;
  cursor: pointer;
}
.editor .ql-editor video.ql-video {
  background: #000;
}
.editor.is-readonly .ql-editor img,
.editor.is-readonly .ql-editor video.ql-video {
  cursor: default;
}
.ql-media-resize-overlay {
  position: absolute;
  box-sizing: border-box;
  border: 2px solid #409eff;
  pointer-events: none;
  z-index: 20;
}
.ql-media-resize-size {
  position: absolute;
  left: 50%;
  bottom: 6px;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  pointer-events: none;
}
.ql-media-resize-handle {
  position: absolute;
  width: 10px;
  height: 10px;
  box-sizing: border-box;
  background: #409eff;
  border: 2px solid #fff;
  border-radius: 1px;
  box-shadow: 0 0 2px rgba(0, 0, 0, 0.35);
  pointer-events: auto;
}
/* 手柄放在媒体内侧，避免超出富文本区域 */
.ql-media-resize-handle--nw {
  left: 0;
  top: 0;
  cursor: nwse-resize;
}
.ql-media-resize-handle--ne {
  right: 0;
  top: 0;
  cursor: nesw-resize;
}
.ql-media-resize-handle--sw {
  left: 0;
  bottom: 0;
  cursor: nesw-resize;
}
.ql-media-resize-handle--se {
  right: 0;
  bottom: 0;
  cursor: nwse-resize;
}
.quill-img {
  display: none;
}
.ql-snow .ql-tooltip[data-mode='link']::before {
  content: '请输入链接地址:';
}
.ql-snow .ql-tooltip.ql-editing a.ql-action::after {
  border-right: 0;
  content: '保存';
  padding-right: 0;
}
.ql-snow .ql-tooltip[data-mode='video']::before {
  content: '请输入视频地址:';
}
.ql-snow .ql-picker.ql-size .ql-picker-label::before,
.ql-snow .ql-picker.ql-size .ql-picker-item::before {
  content: '14px';
}
.ql-snow .ql-picker.ql-size .ql-picker-label[data-value='small']::before,
.ql-snow .ql-picker.ql-size .ql-picker-item[data-value='small']::before {
  content: '10px';
}
.ql-snow .ql-picker.ql-size .ql-picker-label[data-value='large']::before,
.ql-snow .ql-picker.ql-size .ql-picker-item[data-value='large']::before {
  content: '18px';
}
.ql-snow .ql-picker.ql-size .ql-picker-label[data-value='huge']::before,
.ql-snow .ql-picker.ql-size .ql-picker-item[data-value='huge']::before {
  content: '32px';
}
.ql-snow .ql-picker.ql-header .ql-picker-label::before,
.ql-snow .ql-picker.ql-header .ql-picker-item::before {
  content: '文本';
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value='1']::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value='1']::before {
  content: '标题1';
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value='2']::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value='2']::before {
  content: '标题2';
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value='3']::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value='3']::before {
  content: '标题3';
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value='4']::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value='4']::before {
  content: '标题4';
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value='5']::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value='5']::before {
  content: '标题5';
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value='6']::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value='6']::before {
  content: '标题6';
}
.ql-snow .ql-picker.ql-font .ql-picker-label::before,
.ql-snow .ql-picker.ql-font .ql-picker-item::before {
  content: '标准字体';
}
.ql-snow .ql-picker.ql-font .ql-picker-label[data-value='serif']::before,
.ql-snow .ql-picker.ql-font .ql-picker-item[data-value='serif']::before {
  content: '衬线字体';
}
.ql-snow .ql-picker.ql-font .ql-picker-label[data-value='monospace']::before,
.ql-snow .ql-picker.ql-font .ql-picker-item[data-value='monospace']::before {
  content: '等宽字体';
}
</style>
