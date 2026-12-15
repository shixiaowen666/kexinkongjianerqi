<template>
  <FileViewer v-model="visible" :file-url="fileUrl" />
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  modelValue: boolean;
  /** PDF 文件地址 */
  fileUrl?: string;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  fileUrl: '/src/views/userCenter/productManage/商务文件-济南普瑞赛斯工贸有限公司.pdf'
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
});
</script>
