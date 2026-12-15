<!--
  标题：         省市区级联选择
  功能：         地域范围按接口省市区树选择，可停在任意一级
  说明：         v-model 为最后一级区划编码，如小店区「140105」；历史路径仍可回显
  当前版本：     1.1
  创建信息：     Created by 杨一良 on 2026-10-10
  修改记录：
  修改人：        杨一良
    -  2026-10-12：区划数据改为 /system/area/tree，不再使用本地省市区组件
    -  2026-10-12：区划接口失败后，再次进入或展开选择器会重新请求
    -  2026-10-12：选中后只回写最后一级区划编码
-->
<template>
  <div class="region-cascader">
    <el-cascader
      :model-value="selectedPath"
      :options="areaTree"
      :props="cascaderProps"
      :placeholder="placeholder"
      :disabled="disabled || loading"
      filterable
      clearable
      separator=" / "
      @change="handleRegionChange"
      @visible-change="handleVisibleChange"
    />
    <div v-if="unmatchedText" class="region-cascader__legacy">原地域范围「{{ unmatchedText }}」无法匹配区划，请重新选择</div>
  </div>
</template>

<script lang="ts" setup name="regionCascader">
import { computed, onActivated, onMounted, ref } from 'vue';
import type { CascaderValue } from 'element-plus';
import { loadAreaTree, resolveAreaCodes, formatAreaScope, type AreaTreeNode } from '@/api/system/area';

interface Props {
  /** 地域范围：最后一级区划编码，或历史名称路径 */
  modelValue?: string;
  placeholder?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  placeholder: '请选择地域范围（省/市/区）',
  disabled: false
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

/** 允许选择到省、市或区任意一级 */
const cascaderProps = {
  checkStrictly: true,
  emitPath: true,
  value: 'value',
  label: 'label',
  children: 'children'
};

const areaTree = ref<AreaTreeNode[]>([]);
const loading = ref(false);

/** 已有数据不再请求；上次失败则重新拉取 */
const loadTree = async () => {
  if (loading.value || areaTree.value.length) return;
  loading.value = true;
  try {
    areaTree.value = await loadAreaTree();
  } catch (err) {
    console.error('省市区树请求失败：', err);
    areaTree.value = [];
  } finally {
    loading.value = false;
  }
};

onMounted(loadTree);
onActivated(loadTree);

/** 展开下拉时若上次失败，再请求一次 */
const handleVisibleChange = (visible: boolean) => {
  if (visible) {
    loadTree();
  }
};

const selectedPath = computed(() => resolveAreaCodes(props.modelValue, areaTree.value));

/** 历史值对不上区划树时提示重新选择，避免回显空白却仍提交旧值 */
const unmatchedText = computed(() => {
  const text = props.modelValue.trim();
  if (!text || loading.value || !areaTree.value.length || selectedPath.value.length) return '';
  return formatAreaScope(text, areaTree.value) || text;
});

/** 选中或清空后只回写最后一级区划编码 */
const handleRegionChange = (value: CascaderValue | null | undefined) => {
  const codes = Array.isArray(value) ? value.map((item) => String(item)) : [];
  emit('update:modelValue', codes[codes.length - 1] ?? '');
};
</script>

<style lang="scss" scoped>
.region-cascader {
  width: 100%;

  :deep(.el-cascader) {
    width: 100%;
  }
}

.region-cascader__legacy {
  margin-top: 4px;
  color: #e6a23c;
  font-size: 12px;
  line-height: 1.4;
}
</style>
