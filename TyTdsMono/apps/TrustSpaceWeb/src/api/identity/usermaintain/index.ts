import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 查询demo测试列表
 * @param query
 * @returns {*}
 */

export const listDemo = (query?: any): AxiosPromise<[]> => {
  return request({
    url: '/identity/userMaintain/list',
    method: 'get',
    params: query
  });
};
