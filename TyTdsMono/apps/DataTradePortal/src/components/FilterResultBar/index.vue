<template>
  <div class="filter-result-bar">
    <div class="filter-result-bar__main">
      <p class="filter-result-bar__count">
        共找到 <span class="filter-result-bar__num">{{ total }}</span> 个结果
      </p>
      <div v-if="selectedTags.length" class="filter-result-bar__filters">
        <div class="filter-result-bar__tags">
          <span v-for="tag in selectedTags" :key="`${tag.key}-${tag.value}`" class="filter-tag">
            <span class="filter-tag__text">{{ tag.label }}</span>
            <button type="button" class="filter-tag__close" aria-label="移除筛选" @click="removeTag(tag)">×</button>
          </span>
        </div>
        <button type="button" class="filter-result-bar__clear" @click="clearTags">清空</button>
      </div>
    </div>
    <div v-if="$slots.actions" class="filter-result-bar__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export interface FilterResultOption {
  label: string;
  value: string | number;
}

export interface FilterResultTreeOption extends FilterResultOption {
  children?: FilterResultOption[];
}

export interface FilterResultGroup {
  key: string;
  options: FilterResultOption[];
  treeOptions?: FilterResultTreeOption[];
}

export interface FilterResultTag {
  key: string;
  value: string | number;
  label: string;
}

const props = defineProps<{
  total: number;
  filters: Record<string, Array<string | number>>;
  filterGroups: FilterResultGroup[];
}>();

const emit = defineEmits<{
  remove: [tag: FilterResultTag];
  clear: [];
}>();

const selectedTags = computed<FilterResultTag[]>(() => {
  const tags: FilterResultTag[] = [];

  props.filterGroups.forEach((group) => {
    const selected = props.filters[group.key] ?? [];
    if (!selected.length) return;

    if (group.treeOptions?.length) {
      group.treeOptions.forEach((parent) => {
        (parent.children ?? []).forEach((child) => {
          if (selected.some((value) => String(value) === String(child.value))) {
            tags.push({ key: group.key, value: child.value, label: child.label });
          }
        });
      });
      return;
    }

    selected.forEach((value) => {
      const option = group.options.find((item) => String(item.value) === String(value));
      if (option) {
        tags.push({ key: group.key, value, label: option.label });
      }
    });
  });

  return tags;
});

const removeTag = (tag: FilterResultTag) => {
  emit('remove', tag);
};

const clearTags = () => {
  emit('clear');
};
</script>

<style src="./index.scss" scoped></style>
