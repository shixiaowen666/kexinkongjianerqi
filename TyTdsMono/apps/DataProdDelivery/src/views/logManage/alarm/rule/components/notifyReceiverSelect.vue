<!--
  标题：      notifyReceiverSelect.vue
  功能：      告警规则通知对象选择（部门树 + 部门用户）
  说明：      先 GET /system/user/deptTree，再按部门 GET /system/user/list/dept/{deptId}
  当前版本：  1.1
  创建信息：  Created by 杨一良 on 2026-08-13
  修改记录：
  修改人：        杨一良
    -  2026-08-13：按后端约定接入部门树与部门用户接口
    -  2026-08-13：用户 ID 改为字符串，避免雪花精度丢失
    -  2026-08-18：超过 3 人折叠为 +X人
-->
<template>
  <div class="notify-receiver-select">
    <div class="selected-panel" @click="handleOpen">
      <template v-if="selectedUsers.length">
        <el-tag
          v-for="user in displayUsers"
          :key="user.userId"
          class="selected-tag"
          closable
          type="info"
          @close.stop="handleRemove(user.userId)"
        >
          {{ user.nickName || user.userName || user.userId }}
        </el-tag>
        <el-tag v-if="overflowCount > 0" class="selected-tag" type="info">+{{ overflowCount }}人</el-tag>
      </template>
      <span v-else class="placeholder">请选择通知对象</span>
      <el-button class="select-btn" link type="primary" @click.stop="handleOpen">选择</el-button>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="选择通知对象"
      width="720px"
      append-to-body
      destroy-on-close
      @closed="handleDialogClosed"
    >
      <el-row :gutter="16" class="picker-body">
        <el-col :span="8">
          <el-input v-model="deptFilter" clearable placeholder="筛选部门" prefix-icon="Search" />
          <el-tree
            ref="deptTreeRef"
            class="dept-tree"
            node-key="id"
            :data="deptOptions"
            :props="{ label: 'label', children: 'children' }"
            :expand-on-click-node="false"
            :filter-node-method="filterDeptNode"
            highlight-current
            default-expand-all
            @node-click="handleDeptClick"
          />
        </el-col>
        <el-col :span="16">
          <div class="user-toolbar">
            <span class="user-toolbar__tip">{{ currentDeptLabel || '请先选择部门' }}</span>
            <el-checkbox
              v-if="deptUserList.length"
              :model-value="isAllChecked"
              :indeterminate="isIndeterminate"
              @change="handleCheckAllChange"
            >
              全选当前部门
            </el-checkbox>
          </div>
          <el-scrollbar max-height="360px" v-loading="userLoading">
            <el-checkbox-group v-model="draftIds" class="user-list">
              <el-checkbox v-for="user in deptUserList" :key="user.userId" :value="String(user.userId)" class="user-item">
                {{ user.nickName || user.userName }}
                <span v-if="user.userName && user.nickName" class="user-item__name">({{ user.userName }})</span>
              </el-checkbox>
            </el-checkbox-group>
            <el-empty v-if="!userLoading && currentDeptId != null && !deptUserList.length" description="该部门暂无用户" :image-size="64" />
            <el-empty v-else-if="!userLoading && currentDeptId == null" description="请选择左侧部门" :image-size="64" />
          </el-scrollbar>
        </el-col>
      </el-row>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleConfirm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="NotifyReceiverSelect">
import { computed, ref, watch } from 'vue';
import { deptTreeSelect, listUserByDeptId, optionSelect } from '@/api/system/user';
import type { UserVO } from '@/api/system/user/types';
import type { DeptTreeVO } from '@/api/system/dept/types';

const toUserId = (id: string | number) => String(id).trim();

const props = withDefaults(
  defineProps<{
    /** 已选用户 ID（字符串，兼容雪花 ID） */
    modelValue?: string[];
    /** 折叠展示的最大标签数 */
    maxCollapseTags?: number;
  }>(),
  {
    modelValue: () => [],
    maxCollapseTags: 3
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
  change: [value: string[]];
}>();

const dialogVisible = ref(false);
const deptFilter = ref('');
const deptOptions = ref<DeptTreeVO[]>([]);
const deptTreeRef = ref<ElTreeInstance>();
const currentDeptId = ref<string | number>();
const currentDeptLabel = ref('');
const deptUserList = ref<UserVO[]>([]);
const userLoading = ref(false);
/** 弹窗内草稿选中 ID */
const draftIds = ref<string[]>([]);
/** 已确认选中的用户详情（用于标签展示） */
const selectedUsers = ref<UserVO[]>([]);
/** 跨部门用户缓存，避免切部门丢名称 */
const userCache = ref<Map<string, UserVO>>(new Map());

const displayUsers = computed(() => selectedUsers.value.slice(0, props.maxCollapseTags));
const overflowCount = computed(() => Math.max(0, selectedUsers.value.length - props.maxCollapseTags));

const draftIdSet = computed(() => new Set(draftIds.value));
const isAllChecked = computed(() => {
  if (!deptUserList.value.length) return false;
  return deptUserList.value.every((user) => draftIdSet.value.has(toUserId(user.userId)));
});
const isIndeterminate = computed(() => {
  if (!deptUserList.value.length) return false;
  const checkedCount = deptUserList.value.filter((user) => draftIdSet.value.has(toUserId(user.userId))).length;
  return checkedCount > 0 && checkedCount < deptUserList.value.length;
});

watch(deptFilter, (val) => {
  deptTreeRef.value?.filter(val);
});

/** 外部 modelValue 变化时同步展示用户 */
watch(
  () => props.modelValue,
  async (ids) => {
    await syncSelectedUsers(ids || []);
  },
  { immediate: true, deep: true }
);

/** 过滤部门树节点 */
const filterDeptNode = (value: string, data: DeptTreeVO) => {
  if (!value) return true;
  return (data.label || '').includes(value);
};

/** 写入用户缓存 */
const cacheUsers = (users: UserVO[]) => {
  users.forEach((user) => {
    userCache.value.set(toUserId(user.userId), user);
  });
};

/**
 * 按 ID 列表同步展示用户：
 * 优先缓存，缺失时一次 optionselect(userIds) 查询
 */
const syncSelectedUsers = async (ids: string[]) => {
  const uniqueIds = [...new Set(ids.map(toUserId).filter(Boolean))];
  if (!uniqueIds.length) {
    selectedUsers.value = [];
    return;
  }

  const missing = uniqueIds.filter((id) => !userCache.value.has(id));
  if (missing.length) {
    try {
      const res = await optionSelect(missing);
      cacheUsers(res.data || []);
    } catch {
      // 忽略名称解析失败，仍展示 ID
    }
  }

  selectedUsers.value = uniqueIds.map((id) => {
    const cached = userCache.value.get(id);
    if (cached) return cached;
    return { userId: id, nickName: id, userName: '' } as UserVO;
  });
};

/** 加载部门树 */
const loadDeptTree = async () => {
  const res = await deptTreeSelect();
  deptOptions.value = res.data || [];
};

/** 按部门加载用户 */
const loadDeptUsers = async (deptId: string | number) => {
  userLoading.value = true;
  try {
    const res = await listUserByDeptId(deptId);
    const list = res.data || [];
    deptUserList.value = list;
    cacheUsers(list);
  } catch {
    deptUserList.value = [];
  } finally {
    userLoading.value = false;
  }
};

/** 打开选人弹窗 */
const handleOpen = async () => {
  dialogVisible.value = true;
  draftIds.value = [...(props.modelValue || [])].map(toUserId).filter(Boolean);
  currentDeptId.value = undefined;
  currentDeptLabel.value = '';
  deptUserList.value = [];
  deptFilter.value = '';
  await loadDeptTree();
};

/** 点击部门节点 */
const handleDeptClick = (data: DeptTreeVO) => {
  currentDeptId.value = data.id;
  currentDeptLabel.value = data.label || '';
  loadDeptUsers(data.id);
};

/** 全选/取消当前部门用户 */
const handleCheckAllChange = (checked: boolean | string | number) => {
  const isChecked = checked === true;
  const deptIds = deptUserList.value.map((user) => toUserId(user.userId));
  if (isChecked) {
    draftIds.value = [...new Set([...draftIds.value, ...deptIds])];
  } else {
    const removeSet = new Set(deptIds);
    draftIds.value = draftIds.value.filter((id) => !removeSet.has(id));
  }
};

/** 移除已选用户 */
const handleRemove = (userId: string | number) => {
  const id = toUserId(userId);
  const next = (props.modelValue || []).map(toUserId).filter((item) => item !== id);
  emit('update:modelValue', next);
  emit('change', next);
};

/** 确认选择 */
const handleConfirm = () => {
  const next = [...new Set(draftIds.value.map(toUserId).filter(Boolean))];
  emit('update:modelValue', next);
  emit('change', next);
  dialogVisible.value = false;
};

/** 弹窗关闭清理临时状态 */
const handleDialogClosed = () => {
  deptFilter.value = '';
  currentDeptId.value = undefined;
  currentDeptLabel.value = '';
  deptUserList.value = [];
};
</script>

<style scoped lang="scss">
.notify-receiver-select {
  width: 100%;
}

.selected-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 4px 8px;
  border-radius: 4px;
  background: #f7f8fa;
  cursor: pointer;
}

.selected-tag {
  margin: 0;
}

.placeholder {
  flex: 1;
  color: #a8abb2;
  font-size: 14px;
}

.select-btn {
  margin-left: auto;
}

.picker-body {
  min-height: 400px;
}

.dept-tree {
  margin-top: 8px;
  max-height: 360px;
  overflow: auto;
}

.user-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  min-height: 32px;
}

.user-toolbar__tip {
  color: #8c8c8c;
  font-size: 13px;
}

.user-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
}

.user-item {
  margin-right: 0;
  height: 32px;
  padding: 0 8px;
  border-radius: 4px;

  &:hover {
    background: #f5f7fa;
  }
}

.user-item__name {
  margin-left: 4px;
  color: #8c8c8c;
  font-size: 12px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
