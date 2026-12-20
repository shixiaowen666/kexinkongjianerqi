/**
 * 标题：      logManage/alarm/rule/constants.ts
 * 功能：      告警规则页面常量
 * 说明：      筛选项、表单选项与展示文案（枚举对齐后端接口）
 * 当前版本：  1.5
 * 创建信息：  Created by 杨一良 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-11：按原型补充指标联动、通知多选、重复通知间隔
 *   -  2026-08-13：联调对齐 GT/SITE 等接口枚举
 *   -  2026-08-13：选全部采集源时 serviceCodes 传字典全部服务
 *   -  2026-08-13：通知对象改为真实用户 ID，展示依赖姓名映射
 *   -  2026-08-13：通知渠道改用字典 notify_channel
 *   -  2026-08-13：告警级别改用字典 alert_level
 *   -  2026-08-13：采集源改用字典 service_code
 *   -  2026-08-13：兼容接口返回 serviceCode 单值
 *   -  2026-08-13：告警级别展示统一走字典（兼容编码/文案）
 *   -  2026-08-13：告警级别接口直接返回文案，取消编码回填
 *   -  2026-08-18：监控指标改用字典 metric_code，匹配不到显示原始编码
 *   -  2026-08-18：按指标文案联动持续时长/统计周期与阈值单位
 *   -  2026-09-13：CPU/磁盘/内存/Http 均需持续时间，仅失败登录次数用统计周期
 
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
*/

import type { AlarmRuleBo, AlarmRuleForm, AlarmRuleVo, CompareOperatorEnum, EvaluationModeEnum } from '@/api/logManage/alarm/rule/types';

/** 不通知编码（仅前端表单互斥用，不在字典中） */
export const NOTIFY_NONE_VALUE = 'NONE';

/** 告警通知渠道字典类型 */
export const NOTIFY_CHANNEL_DICT_TYPE = 'notify_channel';

/** 告警级别字典类型 */
export const ALERT_LEVEL_DICT_TYPE = 'alert_level';

/** 采集源 / 微服务编码字典类型 */
export const SERVICE_CODE_DICT_TYPE = 'service_code';

/** 监控指标字典类型 */
export const METRIC_CODE_DICT_TYPE = 'metric_code';

/** 字典选项（label/value） */
export type DictOptionItem = { label: string; value: string | number };

/** 监控指标字段展示模式 */
export type MetricFieldMode = 'threshold_only' | 'with_duration' | 'with_stat_period';

/**
 * 监控指标展示：字典 metric_code 匹配到则显示文案，否则显示原始编码
 * @param row 规则/记录行，或直接传入 metricCode
 * @param metricDict 字典 metric_code 选项
 */
export const getMetricLabel = (row?: { metricCode?: string; metricName?: string } | string | null, metricDict: DictOptionItem[] = []) => {
  if (row == null || row === '') return '无';
  const code = typeof row === 'string' ? row : row.metricCode;
  if (code == null || code === '') return '无';
  const hit = metricDict.find((item) => String(item.value) === String(code));
  return hit?.label ? String(hit.label) : String(code);
};

/** 采集源「全部」占位值（提交时展开为字典全部服务） */
export const COLLECT_SOURCE_ALL_VALUE = 'ALL';

/**
 * 组装采集源选项：前端「全部」+ 字典 service_code
 * @param serviceDict 字典 service_code 选项
 */
export const buildCollectSourceOptions = (serviceDict: DictOptionItem[] = []) => [
  { label: '全部', value: COLLECT_SOURCE_ALL_VALUE },
  ...serviceDict.map((item) => ({ label: item.label, value: String(item.value) }))
];

/** 字典中的全部服务编码 */
export const getAllCollectSourceCodes = (serviceDict: DictOptionItem[] = []): string[] =>
  serviceDict.map((item) => String(item.value)).filter(Boolean);

/** 比较运算符选项（接口值，下拉展示含符号） */
export const COMPARE_OPERATOR_OPTIONS = [
  { label: '大于 >', value: 'GT', symbol: '>' },
  { label: '大于等于 ≥', value: 'GE', symbol: '≥' },
  { label: '小于 <', value: 'LT', symbol: '<' },
  { label: '小于等于 ≤', value: 'LE', symbol: '≤' },
  { label: '等于 =', value: 'EQ', symbol: '=' },
  { label: '不等于 ≠', value: 'NE', symbol: '≠' }
] as const;

/** 统计周期选项（分钟） */
export const STAT_PERIOD_OPTIONS = [
  { label: '1分钟', value: 1 },
  { label: '5分钟', value: 5 },
  { label: '15分钟', value: 15 },
  { label: '60分钟', value: 60 }
] as const;

/** 持续时间默认值（分钟） */
export const DEFAULT_DURATION_MINUTES = 1;

/** 统计周期默认值（分钟） */
export const DEFAULT_STAT_PERIOD_MINUTES = 1;

/** 重复通知间隔(分钟)选项，默认 10 分钟 */
export const REPEAT_INTERVAL_OPTIONS = [
  { label: '1分钟', value: 1 },
  { label: '5分钟', value: 5 },
  { label: '10分钟', value: 10 },
  { label: '15分钟', value: 15 },
  { label: '30分钟', value: 30 },
  { label: '60分钟', value: 60 }
] as const;

/** 重复通知间隔默认值（分钟） */
export const DEFAULT_REPEAT_INTERVAL = 10;

/**
 * 组装表单通知方式选项：前端「不通知」+ 字典渠道
 * @param channelDict 字典 notify_channel 选项
 */
export const buildNotifyMethodOptions = (channelDict: DictOptionItem[] = []) => [
  { label: '不通知', value: NOTIFY_NONE_VALUE },
  ...channelDict.map((item) => ({ label: item.label, value: String(item.value) }))
];

/** 弹窗标题 */
export const ALARM_RULE_DIALOG_TITLES = {
  create: '新建告警规则',
  edit: '编辑告警规则',
  detail: '告警规则详情'
} as const;

/** 拼接指标编码与字典文案，便于按名称判断联动 */
const getMetricMatchText = (metric?: string, metricDict: DictOptionItem[] = []) => {
  if (metric == null || metric === '') return '';
  return `${metric} ${getMetricLabel(metric, metricDict)}`;
};

/** 次数类指标：失败登录次数等 */
const isCountMetric = (metric?: string, metricDict: DictOptionItem[] = []) => {
  if (!metric) return false;
  if (/^login_fail$/i.test(metric)) return true;
  const text = getMetricMatchText(metric, metricDict);
  return /失败登录|次数|count/i.test(text) && !/使用率|错误率/.test(text);
};

/**
 * 按监控指标决定阈值外字段展示（优先字典文案，兼容历史编码）
 * - CPU使用率 / 磁盘使用率 / 内存使用率 / Http错误率：阈值 + 持续时间
 * - 失败登录次数：阈值 + 统计周期
 * 持续时间与统计周期互斥，不可同时展示
 */
export const getMetricFieldMode = (metric?: string, metricDict: DictOptionItem[] = []): MetricFieldMode => {
  if (metric == null || metric === '') return 'threshold_only';
  if (isCountMetric(metric, metricDict)) return 'with_stat_period';
  return 'with_duration';
};

/** 展示用阈值单位：使用率/错误率为 %，次数类为 次/条 */
export const getThresholdUnitLabel = (metric?: string, metricDict: DictOptionItem[] = []): string => {
  if (!metric) return '';
  if (isCountMetric(metric, metricDict)) return '次/条';
  return '%';
};

/** 接口阈值单位 */
export const getThresholdUnitCode = (metric?: string, metricDict: DictOptionItem[] = []): string => {
  if (isCountMetric(metric, metricDict)) return 'COUNT';
  return 'PERCENT';
};

/** 解析可能为 JSON 字符串的数组字段 */
export const parseJsonArray = <T = string>(raw?: string | T[] | null): T[] => {
  if (raw == null || raw === '') return [];
  if (Array.isArray(raw)) return raw as T[];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(raw)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean) as T[];
  }
};

/**
 * 通知渠道展示
 * @param raw 渠道编码列表或 JSON 字符串
 * @param channelDict 字典 notify_channel 选项
 */
export const getNotifyChannelsText = (raw?: string | string[], channelDict: DictOptionItem[] = []) => {
  const codes = parseJsonArray<string>(raw).map((item) => String(item));
  if (!codes.length) return '无';
  return codes
    .map((code) => {
      const hit =
        channelDict.find((item) => String(item.value).toUpperCase() === code.toUpperCase()) ||
        channelDict.find((item) => String(item.label) === code);
      return hit?.label || code;
    })
    .join('、');
};

/**
 * 通知对象展示
 * @param raw 接收人 ID 列表或 JSON 字符串
 * @param nameMap userId -> 昵称/用户名
 */
export const getNotifyReceiversText = (raw?: string | Array<string | number>, nameMap?: Record<string, string>) => {
  const ids = parseNotifyReceiverIds(raw);
  if (!ids.length) return '无';
  return ids.map((id) => nameMap?.[id] || id).join('、');
};

/**
 * 解析通知人 ID（全程字符串，避免雪花 ID 精度丢失）
 * 兼容：JSON 数组字符串 / 真实数组 / 逗号分隔
 */
export const parseNotifyReceiverIds = (raw?: string | Array<string | number> | null): string[] => {
  if (raw == null || raw === '') return [];
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((item) => String(item).trim()).filter(Boolean))];
  }
  const text = String(raw).trim();
  if (text.startsWith('[')) {
    try {
      // 超过安全整数位数的数字先加引号，再 JSON.parse
      const safe = text.replace(/(-?\d{16,})/g, '"$1"');
      const parsed = JSON.parse(safe);
      if (Array.isArray(parsed)) {
        return [...new Set(parsed.map((item) => String(item).trim()).filter(Boolean))];
      }
    } catch {
      // 继续按分隔符解析
    }
  }
  return [
    ...new Set(
      text
        .replace(/^\[|\]$/g, '')
        .split(/[,，、]/)
        .map((item) => item.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    )
  ];
};

/** 从列表行中收集通知人 ID（去重，字符串） */
export const collectNotifyReceiverIds = (rows: Array<{ notifyEnabled?: number; notifyReceivers?: string | Array<string | number> }>): string[] => {
  const ids = new Set<string>();
  rows.forEach((row) => {
    if (row.notifyEnabled === 0) return;
    parseNotifyReceiverIds(row.notifyReceivers).forEach((id) => ids.add(id));
  });
  return [...ids];
};

/** 是否覆盖字典全部服务 */
export const isAllCollectSources = (codes: string[], serviceDict: DictOptionItem[] = []) => {
  const allCodes = getAllCollectSourceCodes(serviceDict);
  if (!allCodes.length || !codes.length || codes.length < allCodes.length) return false;
  const set = new Set(codes);
  return allCodes.every((code) => set.has(code));
};

/**
 * 从 Vo 解析采集源编码列表（兼容 serviceCodes / serviceCode）
 */
export const resolveServiceCodesFromVo = (row: Pick<AlarmRuleVo, 'serviceCodes' | 'serviceCode' | 'sourceScope'>): string[] => {
  const fromCodes = parseJsonArray<string>(row.serviceCodes as string | string[] | null | undefined);
  if (fromCodes.length) return fromCodes.map((item) => String(item)).filter(Boolean);
  const single = row.serviceCode;
  if (single == null || single === '') return [];
  // 单值也可能是 JSON 数组字符串
  const parsed = parseJsonArray<string>(single);
  if (parsed.length) return parsed.map((item) => String(item)).filter(Boolean);
  return [String(single)];
};

/**
 * 采集源展示
 * @param row 规则行
 * @param serviceDict 字典 service_code 选项
 */
export const getCollectSourceText = (row: Pick<AlarmRuleVo, 'sourceScope' | 'serviceCodes' | 'serviceCode'>, serviceDict: DictOptionItem[] = []) => {
  const codes = resolveServiceCodesFromVo(row);
  if (row.sourceScope === 'ALL' || isAllCollectSources(codes, serviceDict)) return '全部';
  if (!codes.length) return row.sourceScope || '无';
  return codes
    .map((code) => {
      const hit = serviceDict.find((item) => String(item.value) === String(code));
      return hit?.label || code;
    })
    .join('、');
};

/** 触发条件展示 */
export const buildTriggerConditionText = (
  row: Pick<
    AlarmRuleVo,
    'operator' | 'thresholdValue' | 'thresholdUnit' | 'durationMinutes' | 'calculationWindowMinutes' | 'evaluationMode' | 'metricCode'
  >
) => {
  if (row.thresholdValue == null || row.thresholdValue === '') return '无';
  const op = COMPARE_OPERATOR_OPTIONS.find((item) => item.value === row.operator);
  const symbol = op?.symbol || row.operator || '>';
  const unitLabel =
    row.thresholdUnit === 'COUNT' || isCountMetric(row.metricCode)
      ? '次'
      : row.thresholdUnit === 'PERCENT' || !row.thresholdUnit
        ? '%'
        : row.thresholdUnit;
  let text = `${symbol}${row.thresholdValue}${unitLabel}`;
  if (row.evaluationMode === 'DURATION' && row.durationMinutes) {
    text += `持续${row.durationMinutes}分钟`;
  }
  if (row.evaluationMode === 'WINDOW' && row.calculationWindowMinutes) {
    text += `/${row.calculationWindowMinutes}分钟`;
  }
  return text;
};

/**
 * 组装提交用的采集源列表：
 * - 选「全部」：传字典里的全部服务编码
 * - 选具体服务：传勾选的 serviceCode 数组
 */
export const resolveSubmitServiceCodes = (selected: string[], serviceDict: DictOptionItem[] = []): string[] => {
  const codes = (selected || []).filter(Boolean);
  if (!codes.length || codes.includes(COLLECT_SOURCE_ALL_VALUE)) {
    return getAllCollectSourceCodes(serviceDict);
  }
  return codes.filter((code) => code !== COLLECT_SOURCE_ALL_VALUE);
};

/** 从表单组装提交 Bo */
export const buildAlarmRuleBo = (form: AlarmRuleForm, serviceDict: DictOptionItem[] = [], metricDict: DictOptionItem[] = []): AlarmRuleBo => {
  const mode = getMetricFieldMode(form.metricCode, metricDict);
  const evaluationMode: EvaluationModeEnum = mode === 'with_stat_period' ? 'WINDOW' : 'DURATION';
  const selectedSources = form.serviceCodes || [];
  const isAllSource = selectedSources.includes(COLLECT_SOURCE_ALL_VALUE) || !selectedSources.length;
  const serviceCodes = resolveSubmitServiceCodes(selectedSources, serviceDict);
  const channels = (form.notifyChannels || []).filter((item) => item && item !== NOTIFY_NONE_VALUE);
  const notifyEnabled = channels.length > 0 ? 1 : 0;

  const bo: AlarmRuleBo = {
    ruleName: form.ruleName,
    metricCode: form.metricCode,
    sourceScope: isAllSource ? 'ALL' : 'INCLUDE',
    serviceCodes,
    evaluationMode,
    operator: form.operator as CompareOperatorEnum,
    thresholdValue: Number(form.thresholdValue ?? 0),
    thresholdUnit: getThresholdUnitCode(form.metricCode, metricDict),
    alertLevel: form.alertLevel,
    notifyEnabled,
    notifyMessage: form.notifyMessage || undefined,
    notifyRepeatIntervalMinutes: notifyEnabled ? form.notifyRepeatIntervalMinutes : undefined,
    notifyChannels: notifyEnabled ? channels : undefined,
    notifyReceivers: notifyEnabled ? form.notifyReceivers : undefined
  };

  if (form.id != null && form.id !== '') {
    bo.id = form.id;
  }
  if (evaluationMode === 'DURATION' && mode === 'with_duration') {
    bo.durationMinutes = form.durationMinutes;
  }
  if (evaluationMode === 'WINDOW') {
    bo.calculationWindowMinutes = form.calculationWindowMinutes;
  }
  return bo;
};

/** 从详情 Vo 回填表单 */
export const mapVoToAlarmRuleForm = (row: AlarmRuleVo, serviceDict: DictOptionItem[] = []): AlarmRuleForm => {
  const channels = parseJsonArray<string>(row.notifyChannels)
    .map((item) => String(item))
    .filter(Boolean);
  const receivers = parseNotifyReceiverIds(row.notifyReceivers);
  const serviceCodes = resolveServiceCodesFromVo(row);
  const formServiceCodes = row.sourceScope === 'ALL' || isAllCollectSources(serviceCodes, serviceDict) ? [COLLECT_SOURCE_ALL_VALUE] : serviceCodes;

  return {
    id: row.id,
    ruleName: row.ruleName || '',
    metricCode: row.metricCode || '',
    alertLevel: (row.alertLevel as AlarmRuleForm['alertLevel']) || '',
    operator: (row.operator as AlarmRuleForm['operator']) || '',
    thresholdValue: row.thresholdValue,
    durationMinutes: row.durationMinutes,
    calculationWindowMinutes: row.calculationWindowMinutes,
    serviceCodes: formServiceCodes,
    notifyMessage: row.notifyMessage || '',
    notifyChannels: row.notifyEnabled === 0 || channels.length === 0 ? [NOTIFY_NONE_VALUE] : channels,
    notifyReceivers: receivers,
    notifyRepeatIntervalMinutes: row.notifyRepeatIntervalMinutes ?? DEFAULT_REPEAT_INTERVAL,
    status: row.status
  };
};
