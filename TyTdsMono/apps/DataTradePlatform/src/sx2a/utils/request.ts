import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { getToken } from '@/utils/auth';
import { useUserStore } from '@/store/modules/user';
import { tansParams, blobValidate } from '@sx2a/utils/ruoyi';
import cache from '@sx2a/utils/cache';
import { HttpStatus } from '@sx2a/enums/RespEnum';
import { errorCode } from '@sx2a/utils/errorCode';
import { ElMessage, ElMessageBox, ElNotification, ElLoading } from 'element-plus';
import FileSaver from 'file-saver';

/**
 * 二期 A 类（行业空间/生态管理后台） 独立 axios 实例。
 * baseURL 使用 VITE_APP_SX2_BASE_API（指向 backend/kexinshujukongjian），
 * 不修改全局 axios.defaults，不与一期 request.ts 共用实例/拦截器。
 * 登录态复用一期 平台端 的 token（@/utils/auth），401 按一期弹框确认后注销并刷新到站点根地址。
 */
export const isRelogin = { show: false };


export const globalHeaders = () => ({
  Authorization: 'Bearer ' + getToken(),
  clientid: import.meta.env.VITE_APP_SX2_CLIENT_ID || 'e5cd7e4891bf95d1d19206ce24a7b32e',
  'Content-Language': 'zh_CN'
});

const service = axios.create({
  baseURL: import.meta.env.VITE_APP_SX2_BASE_API,
  timeout: 50000,
  transitional: { clarifyTimeoutError: true }
});

service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.headers['Content-Language'] = 'zh_CN';
    config.headers['clientid'] = import.meta.env.VITE_APP_SX2_CLIENT_ID || 'e5cd7e4891bf95d1d19206ce24a7b32e';

    const isToken = config.headers?.isToken === false;
    const isRepeatSubmit = config.headers?.repeatSubmit === false;
    const isSilent = config.headers?.silent === 'true';

    if (getToken() && !isToken) {
      config.headers['Authorization'] = 'Bearer ' + getToken();
    }
    // A 类：管理端请求附加当前子空间上下文（二期后端 TsConstants.SPACE_HEADER）
    if (config.url?.startsWith('/trustspace/')) {
      const spaceId = localStorage.getItem('ts-current-space-id');
      if (spaceId && spaceId !== '""' && spaceId !== 'null') {
        config.headers['X-Space-Id'] = spaceId.replace(/^"|"$/g, '');
      }
    }

    if (config.method === 'get' && config.params) {
      let url = config.url + '?' + tansParams(config.params);
      url = url.slice(0, -1);
      config.params = {};
      config.url = url;
    }

    if (!isRepeatSubmit && (config.method === 'post' || config.method === 'put')) {
      const requestObj = {
        url: config.url,
        data: typeof config.data === 'object' ? JSON.stringify(config.data) : config.data,
        time: new Date().getTime()
      };
      const sessionObj = cache.session.getJSON('sessionObj');
      if (sessionObj === undefined || sessionObj === null || sessionObj === '') {
        cache.session.setJSON('sessionObj', requestObj);
      } else {
        const s_url = sessionObj.url;
        const s_data = sessionObj.data;
        const s_time = sessionObj.time;
        const interval = 500;
        if (s_data === requestObj.data && requestObj.time - s_time < interval && s_url === requestObj.url) {
          const message = '数据正在处理，请勿重复提交';
          console.warn(`[${s_url}]: ` + message);
          return Promise.reject(Object.assign(new Error(message), { silent: isSilent }));
        } else {
          cache.session.setJSON('sessionObj', requestObj);
        }
      }
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error: any) => Promise.reject(error)
);

service.interceptors.response.use(
  (res: AxiosResponse) => {
    const code = res.data?.code || HttpStatus.SUCCESS;
    const msg = errorCode[code] || res.data?.msg || errorCode['default'];
    if (res.request?.responseType === 'blob' || res.request?.responseType === 'arraybuffer') {
      return res.data;
    }
    const requestUrl = String(res.config?.url || '');
    if (code === 401) {
      if (res.config.headers?.silent === 'true') {
        return Promise.reject(Object.assign(new Error(msg || '未登录或无权访问'), { silent: true }));
      }
      if (!getToken()) {
        return Promise.reject(new Error(msg || '未登录或无权访问'));
      }
      if (!isRelogin.show) {
        isRelogin.show = true;
        ElMessageBox.confirm('登录状态已过期，您可以继续留在该页面，或者重新登录', '系统提示', {
          confirmButtonText: '重新登录',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(async () => {
          isRelogin.show = false;
          try {
            await useUserStore().logout();
          } finally {
            window.location.replace(window.location.origin);
          }
        }).catch(() => {
          isRelogin.show = false;
        });
      }
      return Promise.reject('无效的会话，或者会话已过期，请重新登录。');
    } else if (code === HttpStatus.SERVER_ERROR) {
      ElMessage({ message: msg, type: 'error' });
      return Promise.reject(new Error(msg));
    } else if (code === HttpStatus.WARN) {
      ElMessage({ message: msg, type: 'warning' });
      return Promise.reject(new Error(msg));
    } else if (code !== HttpStatus.SUCCESS) {
      if (res.config.headers?.silent !== 'true') {
        ElNotification.error({ title: msg });
      }
      return Promise.reject('error');
    }
    return Promise.resolve(res.data);
  },
  (error: any) => {
    let message = error?.message || '请求失败';
    if (message === 'Network Error') message = '二期后端接口连接异常';
    else if (message.includes('timeout')) message = '二期系统接口请求超时';
    else if (message.includes('Request failed with status code')) message = '二期系统接口' + message.substr(message.length - 3) + '异常';
    if (!(error?.silent || error?.config?.headers?.silent === 'true')) {
      ElMessage({ message, type: 'error', duration: 5 * 1000 });
    }
    return Promise.reject(error);
  }
);

export function download(url: string, params: any, fileName: string) {
  const loading = ElLoading.service({ text: '正在下载数据，请稍候', background: 'rgba(0, 0, 0, 0.7)' });
  return service.post(url, params, {
    transformRequest: [(p: any) => tansParams(p)],
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    responseType: 'blob'
  }).then(async (resp: any) => {
    if (blobValidate(resp)) {
      FileSaver.saveAs(new Blob([resp]), fileName);
    } else {
      const resText = await new Blob([resp]).text();
      const rspObj = JSON.parse(resText);
      ElMessage.error(errorCode[rspObj.code] || rspObj.msg || errorCode['default']);
    }
    loading.close();
  }).catch((r: any) => {
    console.error(r);
    ElMessage.error('下载文件出现错误，请联系管理员！');
    loading.close();
  });
}

export default service;
