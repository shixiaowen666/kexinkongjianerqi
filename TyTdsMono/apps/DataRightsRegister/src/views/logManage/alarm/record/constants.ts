/**
 * 标题：      logManage/alarm/record/constants.ts
 * 功能：      告警记录页面常量
 * 说明：      筛选项、通知状态映射与弹窗标题（对齐 RemoteAlertRecord*）
 * 当前版本：  1.4
 * 创建信息：  Created by 杨一良 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-11：补充通知状态、重新通知相关常量
 *   -  2026-08-13：告警级别改用字典 alert_level
 *   -  2026-08-13：采集源改用字典 service_code
 *   -  2026-08-14：联调对齐查询字段；统一通知状态归一化
 *   -  2026-08-14：通知状态按接口 0~5 对齐；明细按 notifyList
 *   -  2026-08-15：重发选项对齐 forceAll / receiverIds
 *   -  2026-08-15：补充失败渠道详情归一化
 *   -  2026-08-18：监控指标改用字典 metric_code，匹配不到显示原始编码
 *   -  2026-09-23：触发条件兼容规则快照 JSON / 阈值字段
 *   -  2026-09-23：通知明细渠道状态改为 0 失败 / 1 成功
 
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
*/

import type {
  AlarmNotifyStatusEnum,
  AlarmRecordFailedDetailVo,
  AlarmRecordFailedReceiverVo,
  AlarmRecordNotifyVo,
  AlarmRecordVo
} from '@/api/logManage/alarm/record/types';
import { getMetricLabel as resolveMetricLabel, buildTriggerConditionText, type DictOptionItem } from '../rule/constants';
import type { AlarmRuleVo } from '@/api/logManage/alarm/rule/types';

export { METRIC_CODE_DICT_TYPE } from '../rule/constants';

/** 告警级别字典类型 */
export const ALERT_LEVEL_DICT_TYPE = 'alert_level';

/** 采集源 / 微服务编码字典类型 */
export const SERVICE_CODE_DICT_TYPE = 'service_code';

/** 通知渠道字典类型 */
export const NOTIFY_CHANNEL_DICT_TYPE = 'notify_channel';

/** 强制重发选项 value（前端展示用；提交时映射为 forceAll=true） */
export const RENOTIFY_FORCE_ALL_VALUE = '__force_all__';

/** 弹窗标题 */
export const ALARM_RECORD_DIALOG_TITLES = {
  detail: '告警记录详情',
  renotify: '重新通知'
} as const;

/** 通知状态文案 */
export const NOTIFY_STATUS_LABEL_MAP: Record<AlarmNotifyStatusEnum, string> = {
  not_notified: '未通知',
  notifying: '通知中',
  all_success: '全部成功',
  partial_success: '部分成功',
  all_failed: '全部失败',
  no_need: '无需通知'
};

/**
 * 接口通知汇总状态 → 前端编码
 * 0未通知、1通知中、2全部成功、3部分成功、4全部失败、5无需通知
 */
export const normalizeNotifyStatusCode = (raw?: string | number | null): AlarmNotifyStatusEnum | '' => {
  if (raw == null || raw === '') return '';
  const text = String(raw).trim();
  if (text === '未通知') return 'not_notified';
  if (text === '通知中') return 'notifying';
  if (text === '全部成功') return 'all_success';
  if (text === '部分成功') return 'partial_success';
  if (text === '全部失败') return 'all_failed';
  if (text === '无需通知') return 'no_need';

  const lower = text.toLowerCase().replace(/-/g, '_');
  const map: Record<string, AlarmNotifyStatusEnum> = {
    '0': 'not_notified',
    not_notified: 'not_notified',
    not_pushed: 'not_notified',
    '1': 'notifying',
    notifying: 'notifying',
    '2': 'all_success',
    all_success: 'all_success',
    success: 'all_success',
    '3': 'partial_success',
    partial_success: 'partial_success',
    partial: 'partial_success',
    '4': 'all_failed',
    all_failed: 'all_failed',
    failed: 'all_failed',
    '5': 'no_need',
    no_need: 'no_need',
    none: 'no_need'
  };
  return map[lower] || '';
};

/** 列表/详情通知状态展示 */
export const getNotifyStatusLabel = (row?: Pick<AlarmRecordVo, 'notifyStatus' | 'notifyStatusDesc'> | null) => {
  if (!row) return '无';
  if (row.notifyStatusDesc) return row.notifyStatusDesc;
  const code = normalizeNotifyStatusCode(row.notifyStatus);
  if (code) return NOTIFY_STATUS_LABEL_MAP[code];
  if (row.notifyStatus != null && row.notifyStatus !== '' && Number.isNaN(Number(row.notifyStatus))) {
    return String(row.notifyStatus);
  }
  return '无';
};

/** 记录主键（路径 recordId = id） */
export const getAlarmRecordId = (row?: Pick<AlarmRecordVo, 'id'> | null) => {
  if (!row || row.id == null || row.id === '') return '';
  return String(row.id);
};

/** 列表告警 ID 展示：优先 alertCode */
export const getAlarmRecordDisplayId = (row?: AlarmRecordVo | null) => {
  if (!row) return '无';
  return row.alertCode || getAlarmRecordId(row) || '无';
};

/** 监控指标展示（字典 metric_code） */
export const getMetricLabel = (row?: Pick<AlarmRecordVo, 'metricName' | 'metricCode'> | null, metricDict: DictOptionItem[] = []) =>
  resolveMetricLabel(row, metricDict);

/** 采集源展示 */
export const getServiceCodeLabel = (row?: Pick<AlarmRecordVo, 'serviceCode' | 'serviceName'> | null, serviceDict: DictOptionItem[] = []) => {
  if (!row) return '无';
  if (row.serviceName) return row.serviceName;
  const code = row.serviceCode;
  if (code == null || code === '') return '无';
  const hit = serviceDict.find((item) => String(item.value) === String(code));
  return hit?.label || String(code);
};

/** 触发时间（接口字段 createTime） */
export const getTriggerTime = (row?: Pick<AlarmRecordVo, 'createTime'> | null) => row?.createTime || '无';

/** 触发条件：优先 ruleDetail 文案，其次解析快照/阈值字段（与告警规则详情一致） */
export const getTriggerConditionText = (
  row?:
    | (Pick<
        AlarmRecordVo,
        | 'ruleDetail'
        | 'operator'
        | 'thresholdValue'
        | 'thresholdUnit'
        | 'durationMinutes'
        | 'calculationWindowMinutes'
        | 'evaluationMode'
        | 'metricCode'
      > &
        Partial<AlarmRuleVo>)
    | null
) => {
  if (!row) return '无';

  const rawDetail = row.ruleDetail;
  if (typeof rawDetail === 'string') {
    const text = rawDetail.trim();
    if (text && !text.startsWith('{') && !text.startsWith('[')) return text;
    if (text.startsWith('{')) {
      try {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        const fromJson = buildTriggerConditionText({
          operator: String(parsed.operator ?? row.operator ?? ''),
          thresholdValue: (parsed.thresholdValue ?? row.thresholdValue) as number | undefined,
          thresholdUnit: String(parsed.thresholdUnit ?? row.thresholdUnit ?? ''),
          durationMinutes: Number(parsed.durationMinutes ?? row.durationMinutes ?? 0) || undefined,
          calculationWindowMinutes: Number(parsed.calculationWindowMinutes ?? row.calculationWindowMinutes ?? 0) || undefined,
          evaluationMode: String(parsed.evaluationMode ?? row.evaluationMode ?? ''),
          metricCode: String(parsed.metricCode ?? row.metricCode ?? '')
        });
        if (fromJson !== '无') return fromJson;
      } catch {
        return text;
      }
    }
  } else if (rawDetail && typeof rawDetail === 'object') {
    const fromObj = buildTriggerConditionText({
      operator: String((rawDetail as { operator?: string }).operator ?? row.operator ?? ''),
      thresholdValue: ((rawDetail as { thresholdValue?: number }).thresholdValue ?? row.thresholdValue) as number | undefined,
      thresholdUnit: String((rawDetail as { thresholdUnit?: string }).thresholdUnit ?? row.thresholdUnit ?? ''),
      durationMinutes: Number((rawDetail as { durationMinutes?: number }).durationMinutes ?? row.durationMinutes ?? 0) || undefined,
      calculationWindowMinutes:
        Number((rawDetail as { calculationWindowMinutes?: number }).calculationWindowMinutes ?? row.calculationWindowMinutes ?? 0) || undefined,
      evaluationMode: String((rawDetail as { evaluationMode?: string }).evaluationMode ?? row.evaluationMode ?? ''),
      metricCode: String((rawDetail as { metricCode?: string }).metricCode ?? row.metricCode ?? '')
    });
    if (fromObj !== '无') return fromObj;
  }

  return buildTriggerConditionText({
    operator: row.operator,
    thresholdValue: row.thresholdValue as number | undefined,
    thresholdUnit: row.thresholdUnit,
    durationMinutes: row.durationMinutes,
    calculationWindowMinutes: row.calculationWindowMinutes,
    evaluationMode: row.evaluationMode,
    metricCode: row.metricCode
  });
};

/** 当前值（接口字段 triggerValue） */
export const getTriggerValueText = (row?: Pick<AlarmRecordVo, 'triggerValue'> | null) => {
  if (row?.triggerValue == null || row.triggerValue === '') return '无';
  return String(row.triggerValue);
};

/** 渠道是否成功：接口 0 失败 / 1 成功 */
export const isNotifyChannelSuccess = (item?: Pick<AlarmRecordNotifyVo, 'notifyStatus'> | null) => {
  if (!item) return false;
  return Number(item.notifyStatus) === 1 || String(item.notifyStatus) === '1';
};

/** 渠道展示名 */
export const getNotifyChannelLabel = (channel?: string, channelDict: DictOptionItem[] = []) => {
  if (!channel) return '渠道';
  const hit =
    channelDict.find((item) => String(item.value).toUpperCase() === String(channel).toUpperCase()) ||
    channelDict.find((item) => String(item.label) === String(channel));
  return hit?.label || channel;
};

/** 从通知列表汇总通知方式文案 */
export const getNotifyMethodText = (list: AlarmRecordNotifyVo[] = [], channelDict: DictOptionItem[] = []) => {
  const labels = [...new Set(list.map((item) => getNotifyChannelLabel(item.channel, channelDict)).filter(Boolean))];
  return labels.length ? labels.join('、') : '无';
};

/** 按接收人分组通知明细 */
export const groupNotifyListByReceiver = (list: AlarmRecordNotifyVo[] = []) => {
  const map = new Map<string, AlarmRecordNotifyVo[]>();
  list.forEach((item) => {
    if (item.isResend) return;
    const key = item.receiver || '无';
    const arr = map.get(key) || [];
    arr.push(item);
    map.set(key, arr);
  });
  return [...map.entries()].map(([recipientName, channels]) => ({ recipientName, channels }));
};

/** 补发记录 */
export const getResendNotifyList = (list: AlarmRecordNotifyVo[] = []) => list.filter((item) => item.isResend);

/**
 * 是否可重新通知
 * 全部成功 / 无需通知 不展示；其余可重试
 */
export const canRenotifyRecord = (row?: AlarmRecordVo | null) => {
  const code = normalizeNotifyStatusCode(row?.notifyStatus);
  if (!code) return true;
  return code !== 'all_success' && code !== 'no_need';
};

/** 归一化失败渠道详情响应（对齐 userId / username / channels） */
export const normalizeFailedDetailList = (payload?: AlarmRecordFailedDetailVo | unknown | null): AlarmRecordFailedReceiverVo[] => {
  if (!payload) return [];
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as any)?.data)
      ? (payload as any).data
      : Array.isArray((payload as any)?.list)
        ? (payload as any).list
        : [];
  return list
    .map((item: any) => ({
      userId: item?.userId ?? item?.receiverId,
      username: item?.username ?? item?.receiver ?? null,
      channels: Array.isArray(item?.channels)
        ? item.channels.map((ch: unknown) => String(ch || '')).filter(Boolean)
        : item?.channel
          ? [String(item.channel)]
          : []
    }))
    .filter((item: AlarmRecordFailedReceiverVo) => item.userId != null && `${item.userId}` !== '');
};
