/**
 * 标题：      api/trustspace/common/index.ts
 * 功能：      二期公共接口：人员选项搜索（选人下拉）
 * 说明：      所有「选人」场景统一用本接口，禁止直接调用 /system/user/list（业务角色无该权限且受部门数据权限限制）。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsUserOptionVo } from '../types';

export const searchUserOptions = (params: { keyword?: string; userIds?: string; withPhone?: boolean; limit?: number }): AxiosPromise<TsUserOptionVo[]> =>
  request({ url: '/trustspace/common/user/options', method: 'get', params });

/** 获取一期全量用户列表（空间负责人选择等场景） */
export const listUserOptions = (): AxiosPromise<TsUserOptionVo[]> =>
  request({ url: '/trustspace/common/user/list-users', method: 'get' });
