<!--
  标题：      logQueryDetailDialog.vue
  功能：      日志查询详情弹窗
  说明：      访问/操作日志展示请求响应；安全、文件监听操作日志展示摘要
  当前版本：  1.6
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-11：按日志类型切换详情布局（对齐原型）
    -  2026-08-13：联调对齐 RemoteOperLogVo 字段
    -  2026-08-15：协议类型/来源系统改用 agreement_type、log_source 字典
    -  2026-08-15：日志类型改用 log_type 字典
    -  2026-09-07：详情来源系统过长时换行，避免挤占相邻字段
    -  2026-09-07：业务类型改用 sys_oper_type 字典（与日志审计一致）
    -  2026-09-07：详情布局仅按日志类型判定；文件监听操作日志走摘要
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    width="640px"
    class="log-detail-dialog--md"
    append-to-body
    destroy-on-close
    align-center
    @close="handleClose"
  >
    <div class="detail-panel" :class="{ 'is-loading': loading }">
      <div class="meta-grid">
        <div class="meta-item">
          <span class="meta-label">日志类型</span>
          <span class="meta-value">
            <dict-tag
              v-if="detail?.logType !== undefined && detail?.logType !== null && detail?.logType !== ''"
              :options="log_type"
              :value="detail.logType"
            />
            <span v-else>无</span>
          </span>
        </div>
        <div class="meta-item">
          <span class="meta-label">协议类型</span>
          <span class="meta-value">
            <dict-tag
              v-if="detail?.agreementType !== undefined && detail?.agreementType !== null && detail?.agreementType !== ''"
              :options="agreement_type"
              :value="detail.agreementType"
            />
            <span v-else>无</span>
          </span>
        </div>
        <div class="meta-item">
          <span class="meta-label">来源系统</span>
          <span class="meta-value">
            <dict-tag v-if="detail?.source" :options="log_source" :value="detail.source" />
            <span v-else>无</span>
          </span>
        </div>
        <div class="meta-item">
          <span class="meta-label">操作人</span>
          <span class="meta-value">{{ operatorDisplay }}</span>
        </div>

        <template v-if="isApiDetail">
          <div class="meta-item">
            <span class="meta-label">操作类型</span>
            <span class="meta-value">
              <span v-if="operatorTypeText" class="tag tag--operation">{{ operatorTypeText }}</span>
              <span v-else>无</span>
            </span>
          </div>
          <div class="meta-item">
            <span class="meta-label">业务类型</span>
            <span class="meta-value">
              <dict-tag
                v-if="detail?.businessType !== undefined && detail?.businessType !== null && detail?.businessType !== ''"
                :options="sys_oper_type"
                :value="detail.businessType"
              />
              <span v-else>无</span>
            </span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发生时间</span>
            <span class="meta-value">{{ detail?.operTime || '无' }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">耗时</span>
            <span class="meta-value">{{ costTimeDisplay }}</span>
          </div>
        </template>

        <template v-else>
          <div v-if="detail?.eventType !== undefined && detail?.eventType !== null" class="meta-item">
            <span class="meta-label">事件类型</span>
            <span class="meta-value">
              <span class="tag tag--event">{{ detail.eventType }}</span>
            </span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发生时间</span>
            <span class="meta-value">{{ detail?.operTime || '无' }}</span>
          </div>
        </template>
      </div>

      <template v-if="isApiDetail">
        <div class="section">
          <div class="section-title">请求参数</div>
          <div class="code-panel">
            <div class="code-panel__bar">
              <span class="code-dot code-dot--red" />
              <span class="code-dot code-dot--yellow" />
              <span class="code-dot code-dot--green" />
              <span class="code-panel__path">{{ requestPathDisplay }}</span>
            </div>
            <highlightjs language="json" :code="requestBodyDisplay" />
          </div>
        </div>
        <div class="section">
          <div class="section-title">响应参数</div>
          <div class="code-panel">
            <div class="code-panel__bar">
              <span class="code-dot code-dot--red" />
              <span class="code-dot code-dot--yellow" />
              <span class="code-dot code-dot--green" />
              <span class="code-panel__path">{{ responseStatusDisplay }}</span>
            </div>
            <highlightjs language="json" :code="responseBodyDisplay" />
          </div>
        </div>
      </template>

      <div v-else class="section">
        <div class="section-title">完整日志内容</div>
        <div class="content-box">{{ detail?.content || detail?.errorMsg || '无' }}</div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="LogQueryDetailDialog">
import { computed, getCurrentInstance, toRefs } from 'vue';
import type { LogQueryVo } from '@/api/logManage/query/types';
import {
  AGREEMENT_TYPE_DICT,
  API_DETAIL_LOG_TYPES,
  LOG_QUERY_DIALOG_TITLES,
  LOG_SOURCE_DICT,
  LOG_TYPE_DICT,
  OPERATOR_TYPE_TEXT_MAP,
  SYS_OPER_TYPE_DICT
} from '../constants';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: LogQueryVo | null;
    loading?: boolean;
    title?: string;
  }>(),
  {
    detail: null,
    loading: false,
    title: LOG_QUERY_DIALOG_TITLES.detail
  }
);

const emit = defineEmits<{
  close: [];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { log_type, agreement_type, log_source, sys_oper_type } = toRefs<any>(
  proxy?.useDict(LOG_TYPE_DICT, AGREEMENT_TYPE_DICT, LOG_SOURCE_DICT, SYS_OPER_TYPE_DICT)
);

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
});

/** 访问/操作日志展示请求响应；安全日志、文件监听操作日志展示摘要内容 */
const isApiDetail = computed(() => {
  const type = props.detail?.logType;
  if (type === undefined || type === null || type === '') return false;
  if (!(API_DETAIL_LOG_TYPES as readonly number[]).includes(Number(type))) return false;
  // 文件监听协议下的操作日志有摘要，不走请求/响应布局
  const agreement = props.detail?.agreementType;
  if (agreement !== undefined && agreement !== null && agreement !== '') {
    const hit = (agreement_type.value || []).find((item: DictDataOption) => String(item.value) === String(agreement));
    if (hit?.label === '文件监听') return false;
  }
  return true;
});
/** 操作人展示 */
const operatorDisplay = computed(() => {
  if (!props.detail?.operName) return '无';
  if (props.detail.deptName) return `${props.detail.operName} (${props.detail.deptName})`;
  return props.detail.operName;
});

const operatorTypeText = computed(() => {
  const type = props.detail?.operatorType;
  if (type === undefined || type === null) return '';
  return OPERATOR_TYPE_TEXT_MAP[type] || String(type);
});

/** 耗时展示 */
const costTimeDisplay = computed(() => {
  if (props.detail?.costTime === undefined || props.detail?.costTime === null) return '无';
  return `${props.detail.costTime}ms`;
});

/** 请求路径栏 */
const requestPathDisplay = computed(() => {
  const method = props.detail?.requestMethod || '';
  const url = props.detail?.operUrl || '';
  const text = `${method} ${url}`.trim();
  return text || '无';
});

const responseStatusDisplay = computed(() => {
  if (props.detail?.status === 0) return '0 正常';
  if (props.detail?.status === 1) return '1 异常';
  return props.detail?.status === undefined || props.detail?.status === null ? '无' : String(props.detail.status);
});

/** 格式化 JSON 展示文本 */
const formatJsonText = (raw?: string) => {
  if (!raw) return '{}';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
};

const requestBodyDisplay = computed(() => formatJsonText(props.detail?.operParam));
const responseBodyDisplay = computed(() => formatJsonText(props.detail?.jsonResult || props.detail?.errorMsg));

/** 关闭详情 */
const handleClose = () => {
  emit('close');
};
</script>

<style scoped lang="scss">
.detail-panel {
  min-height: 120px;
  padding: 16px 20px;
  border-radius: 4px;
  background: #f5f7fa;

  &.is-loading {
    opacity: 0.65;
    pointer-events: none;
  }
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px 12px;
  margin-bottom: 20px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.meta-label {
  font-size: 13px;
  line-height: 20px;
  color: #8c8c8c;
}

.meta-value {
  max-width: 100%;
  font-size: 14px;
  line-height: 22px;
  color: #262626;
  overflow-wrap: anywhere;
  word-break: break-all;

  /* dict-tag / el-tag 默认不换行，长文案会溢出到相邻列 */
  :deep(.el-tag) {
    height: auto;
    max-width: 100%;
    padding-top: 4px;
    padding-bottom: 4px;
    white-space: normal;
    line-height: 1.4;
    word-break: break-all;
  }
}

.tag {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 22px;

  &--operation {
    background: #fff2e8;
    color: #fa541c;
  }

  &--business {
    background: #e6f4ff;
    color: #1677ff;
  }

  &--event {
    background: #fff7e6;
    color: #fa8c16;
  }
}

.section {
  margin-bottom: 16px;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: #262626;
}

.content-box {
  min-height: 72px;
  padding: 12px 14px;
  color: #262626;
  line-height: 22px;
  background: #fff;
  border-radius: 6px;
  word-break: break-all;
  white-space: pre-wrap;
}

.code-panel {
  overflow: hidden;
  border-radius: 8px;
  background: #282c34;

  :deep(.hljs) {
    margin: 0;
    padding: 12px 14px 14px;
    background: transparent;
    font-size: 12px;
    line-height: 1.6;
  }
}

.code-panel__bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px 0;
}

.code-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;

  &--red {
    background: #ff5f56;
  }

  &--yellow {
    background: #ffbd2e;
  }

  &--green {
    background: #27c93f;
  }
}

.code-panel__path {
  margin-left: 8px;
  color: #abb2bf;
  font-size: 12px;
  line-height: 18px;
  word-break: break-all;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
