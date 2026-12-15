import request from '@sx2a/utils/request';

/** 通过 A 类独立请求实例读取二期后端字典（/system/dict/data/type/{dictType}）。 */
export function getSx2aDicts(dictType: string): Promise<any> {
  return request({ url: '/system/dict/data/type/' + dictType, method: 'get' });
}
