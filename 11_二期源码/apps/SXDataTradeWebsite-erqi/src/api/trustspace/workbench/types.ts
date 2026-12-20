/**
 * 标题：      api/trustspace/workbench/types.ts
 * 功能：      两端工作台契约（与后端 workbench/domain/vo、common/domain/vo/TsTodoVo 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
export type WorkbenchPeriod = 'TODAY' | '7D' | '30D' | '90D' | 'YEAR' | 'CUSTOM';

export interface MetricVo {
  key: string;
  label: string;
  value: number;
  prevValue?: number | null;
  /** 环比 %，上期为 0 时 null */
  ratio?: number | null;
  unit: 'COUNT' | 'AMOUNT' | 'PERCENT';
  route?: string | null;
  perms?: string | null;
}

export interface TrendPointVo {
  date: string;
  count: number;
  amount: number;
}

export interface TsTodoVo {
  todoId: number | string;
  spaceId?: number | string;
  endType: 'SPACE' | 'ECO';
  todoType: string;
  title: string;
  bizType: string;
  bizId: number | string;
  bizNo?: string;
  routePath?: string;
  perms?: string;
  priority?: string;
  status: string;
  submitterId?: number | string;
  createTime?: string;
  doneTime?: string;
}

export interface SpaceWorkbenchVo {
  spaceId: number | string;
  spaceName: string;
  spaceCode: string;
  industryCode: string;
  themeColor?: string;
  spaceStatus: string;
  period: WorkbenchPeriod;
  periodStart: string;
  periodEnd: string;
  metrics: MetricVo[];
  trend: TrendPointVo[];
  todos: TsTodoVo[];
  todoTotal: number;
}

export interface EcoWorkbenchVo {
  period: WorkbenchPeriod;
  periodStart: string;
  periodEnd: string;
  scope: 'ALL' | 'DEPT' | 'SELF';
  metrics: MetricVo[];
  trend: TrendPointVo[];
  todos: TsTodoVo[];
  todoTotal: number;
}

export interface WorkbenchQuery {
  period?: WorkbenchPeriod;
  start?: string;
  end?: string;
  spaceId?: number | string;
}
