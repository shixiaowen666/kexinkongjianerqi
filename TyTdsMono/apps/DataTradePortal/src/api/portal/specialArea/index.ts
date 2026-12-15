import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  SpecialZoneListQuery,
  RemoteSpecialZoneVo,
  RemoteSpecialZoneDetailVo,
  ThemeProductsQuery,
  TableDataInfoRemoteSpecialZoneProductVo
} from './types';

/** 查询特色专区列表（默认仅已发布） */
export const getSpecialZoneList = (
  params: SpecialZoneListQuery
): AxiosPromise<RemoteSpecialZoneVo[]> => {
  return request({
    url: '/data-trade-portal/specialZone/list',
    method: 'get',
    params
  });
};

/** 获取专区详情（含基础信息、产品/数商统计、重磅推荐） */
export const getSpecialZoneDetail = (
  zoneId: string
): AxiosPromise<RemoteSpecialZoneDetailVo> => {
  return request({
    url: `/data-trade-portal/specialZone/detail/${zoneId}`,
    method: 'get'
  });
};

/** 查询特色主题产品分页（GET /specialZone/detail/{zoneId}/themeProducts） */
export const getThemeProducts = (
  zoneId: string,
  params: ThemeProductsQuery
): AxiosPromise<TableDataInfoRemoteSpecialZoneProductVo> => {
  return request({
    url: `/data-trade-portal/specialZone/detail/${zoneId}/themeProducts`,
    method: 'get',
    params
  });
};

/** 专区产品展示（已推荐 is_recommend = 1） */
export const getZoneProducts = (): AxiosPromise<TableDataInfoRemoteSpecialZoneProductVo> => {
  return request({
    url: '/data-trade-portal/specialZone/detail/zoneProducts',
    method: 'get'
  });
};
