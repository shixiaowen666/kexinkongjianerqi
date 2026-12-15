import request from '@/utils/request';
import { AxiosPromise } from 'axios';

const BASE_URL = '/data-trade/dataPropertyPublicity';

/** 门户公示大厅列表 - 请求参数 */
export interface PublicHallListQuery {
  /** 数据名称（模糊匹配） */
  dataName?: string;
  /** 申请人名称 / 持有人（模糊匹配） */
  applicantName?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 门户公示大厅列表行（后端 DataPropertyPublicityPageVo） */
export interface DataPropertyPublicityPageVo {
  publicityId?: number | string;
  propertyId?: number | string;
  dataName?: string;
  /** 登记类型名称 */
  registrationTypeName?: string;
  applicantName?: string;
  industryCode?: string;
  industryText?: string;
  dataSource?: string;
  dataSourceText?: string;
  updateFrequency?: string;
  updateFrequencyText?: string;
  dataVolume?: number;
  fileUrl?: string;
  /** 公示开始时间 */
  startTime?: string;
  /** 公示结束时间 */
  endTime?: string;
  /** 剩余公示天数（负数表示已过期） */
  publicityDays?: number;
}

/** 门户公示大厅分页响应 */
export interface PublicHallListResult {
  total?: number;
  rows?: DataPropertyPublicityPageVo[];
  code?: number;
  msg?: string;
}

/**
 * 门户页面 - 分页查询数据资产公示信息列表
 * 条件：propertyStatus 为公示中，且公示 endTime >= 当前时间
 */
export const listPublicHall = (data: PublicHallListQuery): AxiosPromise<PublicHallListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'post',
    data
  });
};

/** 截取日期展示（yyyy-MM-dd） */
export const formatPublicityDate = (value?: string) => {
  if (!value) return '--';
  return value.length >= 10 ? value.slice(0, 10) : value;
};

/** 公示大厅列表项（卡片 / 详情 / 提异议共用） */
export interface PublicHallItem {
  id: number | string;
  /** 公示 ID，提异议 add 接口必填 */
  publicityId: number | string;
  /** 产权 ID，提异议 add 接口必填 */
  propertyId: number | string;
  title: string;
  /** 登记类型名称 */
  registrationTypeName: string;
  /** 产权状态编码（门户列表接口筛选为公示中，默认 1） */
  propertyStatus: string;
  /** 所属行业编码 */
  industryCode: string;
  /** 所属行业文案（接口 Text，优先展示） */
  industryText: string;
  /** 数据来源编码 */
  dataSource: string;
  /** 数据来源文案（接口 Text，优先展示） */
  dataSourceText: string;
  dataHolder: string;
  periodStart: string;
  periodEnd: string;
  remainDays: number;
  description: string;
  dataUsage: string;
}

/** 列表 VO → 页面展示模型（枚举文案由页面 useDict 回显） */
export const mapPublicHallItem = (row: DataPropertyPublicityPageVo): PublicHallItem => {
  const remainDays = Number(row.publicityDays);
  return {
    id: row.publicityId ?? row.propertyId ?? '',
    publicityId: row.publicityId ?? '',
    propertyId: row.propertyId ?? '',
    title: row.dataName || '--',
    registrationTypeName: row.registrationTypeName || '',
    propertyStatus: '1',
    industryCode: row.industryCode || '',
    industryText: row.industryText || '',
    dataSource: row.dataSource || '',
    dataSourceText: row.dataSourceText || '',
    dataHolder: row.applicantName || '--',
    periodStart: formatPublicityDate(row.startTime),
    periodEnd: formatPublicityDate(row.endTime),
    remainDays: Number.isFinite(remainDays) ? Math.max(0, remainDays) : 0,
    description: '--',
    dataUsage: '--'
  };
};
