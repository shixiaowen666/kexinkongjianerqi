import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { useUserStore } from '@/store/modules/user';
import { getToken } from '@/utils/auth';
import { tansParams, blobValidate } from '@/utils/ruoyi';
import cache from '@/plugins/cache';
import { HttpStatus } from '@/enums/RespEnum';
import { errorCode } from '@/utils/errorCode';
import { LoadingInstance } from 'element-plus/es/components/loading/src/loading';
import FileSaver from 'file-saver';
import { getLanguage } from '@/lang';
import { encryptBase64, encryptWithAes, generateAesKey, decryptWithAes, decryptBase64 } from '@/utils/crypto';
import { encrypt, decrypt } from '@/utils/jsencrypt';

const encryptHeader = 'encrypt-key';
let downloadLoadingInstance: LoadingInstance;
// 业务平台标识，后端据此识别交易门户请求（与一期 DataTradePortal/request.ts 保持一致）
const CLIENT_PLAT = 'DataTradePortal';
// 是否显示重新登录
export const isRelogin = { show: false };
export const globalHeaders = () => {
  return {
    Authorization: 'Bearer ' + getToken(),
    clientid: import.meta.env.VITE_APP_CLIENT_ID,
    'Client-Plat': CLIENT_PLAT
  };
};

axios.defaults.headers['Content-Type'] = 'application/json;charset=utf-8';
axios.defaults.headers['clientid'] = import.meta.env.VITE_APP_CLIENT_ID;
axios.defaults.headers['Client-Plat'] = CLIENT_PLAT;
// 创建 axios 实例
const service = axios.create({
  baseURL: import.meta.env.VITE_APP_BASE_API,
  timeout: 50000,
  transitional: {
    // 超时错误更明确
    clarifyTimeoutError: true
  }
});

/** 4A 跳转进行中标志：并发 401 只跳一次，避免重复请求 entry 造成页面抖动 */
let uamLoginRedirecting = false;

/** 浏览器从 bfcache 恢复页面（如从 4A 点返回）时重置跳转标志 */
window.addEventListener('pageshow', (event) => {
  if (event.persisted) uamLoginRedirecting = false;
});

/** 会话过期等场景整页回门户首页（非 4A） */
export const redirectToPortalHome = () => {
  const rawCtx = import.meta.env.VITE_APP_CONTEXT_PATH || '/';
  const ctx = rawCtx.endsWith('/') ? rawCtx : `${rawCtx}/`;
  window.location.replace(`${window.location.origin}${ctx}`);
};

/**
 * 跳 4A 登录页：按一期逻辑调用一期后端 /auth/uam/entry 换取统一认证地址后整页跳转。
 * 取址失败降级站点根地址，避免用户卡在当前页无响应
 */
export const redirectToUamLogin = async () => {
  if (uamLoginRedirecting) return;
  uamLoginRedirecting = true;
  try {
    // entry 接口本身不带 token，拦截器已对其 401 豁免，不会再次触发跳转
    const res: any = await service.get('/auth/uam/entry', {
      baseURL: import.meta.env.VITE_APP_PHASE1_BASE_API || '/phase1-api',
      params: { purpose: 'login' },
      headers: { isToken: false, repeatSubmit: false }
    });
    const url = res?.data?.url || res?.url;
    if (url) {
      // replace 顶掉当前详情页历史：从 4A 点返回时回到来源列表页，而不是回到无数据的详情页白屏
      window.location.replace(url);
      return;
    }
  } catch (e) {
    console.log('[4A] /auth/uam/entry?purpose=login 失败', e);
  }
  window.location.replace(`${window.location.origin}/`);
};

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 对应国际化资源文件后缀
    config.headers['Content-Language'] = getLanguage();
    config.headers['Client-Plat'] = CLIENT_PLAT;

    const isToken = config.headers?.isToken === false;
    // 是否需要防止数据重复提交
    const isRepeatSubmit = config.headers?.repeatSubmit === false;
    // 是否需要加密
    const isEncrypt = config.headers?.isEncrypt === 'true';
    const isSilent = config.headers?.silent === 'true';

    if (getToken() && !isToken) {
      config.headers['Authorization'] = 'Bearer ' + getToken(); // 让每个请求携带自定义token 请根据实际情况自行修改
    }
    // 二期：管理端请求附加当前子空间上下文（后端 TsConstants.SPACE_HEADER），门户/未选择空间时不附加
    if (config.url?.startsWith('/trustspace/')) {
      const spaceId = localStorage.getItem('ts-current-space-id');
      if (spaceId && spaceId !== '""' && spaceId !== 'null') {
        config.headers['X-Space-Id'] = spaceId.replace(/^"|"$/g, '');
      }
    }
    // get请求映射params参数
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
        const s_url = sessionObj.url; // 请求地址
        const s_data = sessionObj.data; // 请求数据
        const s_time = sessionObj.time; // 请求时间
        const interval = 500; // 间隔时间(ms)，小于此时间视为重复提交
        if (s_data === requestObj.data && requestObj.time - s_time < interval && s_url === requestObj.url) {
          const message = '数据正在处理，请勿重复提交';
          console.warn(`[${s_url}]: ` + message);
          // 二期：silent 探测 / 埋点类请求被防重拦截时不弹错误提示，由调用方兜底
          return Promise.reject(Object.assign(new Error(message), { silent: isSilent }));
        } else {
          cache.session.setJSON('sessionObj', requestObj);
        }
      }
    }
    if (import.meta.env.VITE_APP_ENCRYPT === 'true') {
      // 当开启参数加密
      if (isEncrypt && (config.method === 'post' || config.method === 'put')) {
        // 生成一个 AES 密钥
        const aesKey = generateAesKey();
        config.headers[encryptHeader] = encrypt(encryptBase64(aesKey));
        config.data = typeof config.data === 'object' ? encryptWithAes(JSON.stringify(config.data), aesKey) : encryptWithAes(config.data, aesKey);
      }
    }
    // FormData数据去请求头Content-Type
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
service.interceptors.response.use(
  (res: AxiosResponse) => {
    if (import.meta.env.VITE_APP_ENCRYPT === 'true') {
      // 加密后的 AES 秘钥
      const keyStr = res.headers[encryptHeader];
      // 加密
      if (keyStr != null && keyStr != '') {
        const data = res.data;
        // 请求体 AES 解密
        const base64Str = decrypt(keyStr);
        // base64 解码 得到请求头的 AES 秘钥
        const aesKey = decryptBase64(base64Str.toString());
        // aesKey 解码 data
        const decryptData = decryptWithAes(data, aesKey);
        // 将结果 (得到的是 JSON 字符串) 转为 JSON
        res.data = JSON.parse(decryptData);
      }
    }
    // 未设置状态码则默认成功状态
    const code = res.data.code || HttpStatus.SUCCESS;
    // 获取错误信息
    const msg = errorCode[code] || res.data.msg || errorCode['default'];
    // 4A 统一认证代理接口：直接返回后端原始结构，由登录流程自行判断 code
    if (res.config.url?.includes('/auth/uam/')) {
      return res.data;
    }
    // 二进制数据则直接返回
    if (res.request.responseType === 'blob' || res.request.responseType === 'arraybuffer') {
      return res.data;
    }
    if (code === 401) {
      // 4A 入口在进系统之前调用，此时没有 token，不能当成登录过期
      if (res.config.url?.includes('/auth/uam/entry')) {
        return Promise.resolve(res.data);
      }
      // 未登录场景的 401：直接跳 4A 登录页，不弹「会话过期」确认框
      if (!getToken()) {
        void redirectToUamLogin();
        return Promise.reject(new Error(msg || '未登录或无权访问'));
      }
      // prettier-ignore
      if (!isRelogin.show) {
        isRelogin.show = true;
        ElMessageBox.confirm('登录状态已过期，您可以继续留在该页面，或者返回门户首页', '系统提示', {
          confirmButtonText: '返回首页',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(async () => {
          isRelogin.show = false;
          try {
            await useUserStore().logout();
          } catch {
            useUserStore().clearSession();
          }
          // 参考一期：会话过期确认后回门户首页，避免再次自动拉起 4A 造成循环
          redirectToPortalHome();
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
      // 二期：headers.silent === 'true' 的探测类请求（如未读数、未就绪接口）不弹通知，仅 reject 由调用方兜底
      if (res.config.headers?.silent !== 'true') {
        ElNotification.error({ title: msg });
      }
      return Promise.reject('error');
    } else {
      return Promise.resolve(res.data);
    }
  },
  (error: any) => {
    let { message } = error;
    if (message == 'Network Error') {
      message = '后端接口连接异常';
    } else if (message.includes('timeout')) {
      message = '系统接口请求超时';
    } else if (message.includes('Request failed with status code')) {
      message = '系统接口' + message.substr(message.length - 3) + '异常';
    }
    // 二期：headers.silent === 'true' 的请求（埋点 / 探测）失败不弹通知
    if (!(error?.silent || error?.config?.headers?.silent === 'true')) {
      ElMessage({ message: message, type: 'error', duration: 5 * 1000 });
    }
    return Promise.reject(error);
  }
);
// 通用下载方法
export function download(url: string, params: any, fileName: string) {
  downloadLoadingInstance = ElLoading.service({ text: '正在下载数据，请稍候', background: 'rgba(0, 0, 0, 0.7)' });
  // prettier-ignore
  return service.post(url, params, {
      transformRequest: [
        (params: any) => {
          return tansParams(params);
        }
      ],
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      responseType: 'blob'
    }).then(async (resp: any) => {
      const isLogin = blobValidate(resp);
      if (isLogin) {
        const blob = new Blob([resp]);
        FileSaver.saveAs(blob, fileName);
      } else {
        const blob = new Blob([resp]);
        const resText = await blob.text();
        const rspObj = JSON.parse(resText);
        const errMsg = errorCode[rspObj.code] || rspObj.msg || errorCode['default'];
        ElMessage.error(errMsg);
      }
      downloadLoadingInstance.close();
    }).catch((r: any) => {
      console.error(r);
      ElMessage.error('下载文件出现错误，请联系管理员！');
      downloadLoadingInstance.close();
    });
}
// 导出 axios 实例
export default service;
