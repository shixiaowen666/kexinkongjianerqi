import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { IdentifierResolveVo } from './types';

/**
 * 标识解析
 * @param identifier 标识码
 */
export const queryIdentifier = (identifier: string): AxiosPromise<IdentifierResolveVo> => {
  return request({
    url: `/basic-support/idresolve/${encodeURIComponent(identifier)}`,
    method: 'get'
  });
};
