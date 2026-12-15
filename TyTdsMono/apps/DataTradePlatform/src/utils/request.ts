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
import router from '@/router';

const encryptHeader = 'encrypt-key';
const INTERNAL_REQUEST_HEADERS = ['isToken', 'isEncrypt', 'repeatSubmit'] as const;
/** 业务平台标识，与 Client-Role 相互独立 */
const CLIENT_PLAT = 'DataTransaction';
type ClientRole = 'BuyerUser' | 'MerchantUser' | 'PlatformAdmin' | 'khjl' | 'caiwu' | 'deptManger';

/** 统一身份认证页：401 时不弹重新登录框，避免打断认证流程 */
const isThirdAuthPage = () => {
  const route = router.currentRoute.value;
  return route.name === 'thirdAuth' || route.path.includes('thirdAuth');
};

/** 根据当前用户角色生成后端身份校验请求头 Client-Role。Macilitator 按卖方处理 */
const getClientRole = (roles: string[] = []): ClientRole | undefined => {
  if (roles.includes('khjl')) return 'khjl';
  if (roles.includes('caiwu')) return 'caiwu';
  if (roles.includes('deptManger')) return 'deptManger';
  if (roles.includes('PlatformAdmin')) return 'PlatformAdmin';
  if (roles.includes('MerchantUser') || roles.includes('Macilitator')) return 'MerchantUser';
  if (roles.includes('BuyerUser')) return 'BuyerUser';
  return undefined;
};

/** 读取 axios 自定义请求头（兼容 AxiosHeaders） */
const getRequestHeader = (headers: InternalAxiosRequestConfig['headers'], key: string) => {
  if (!headers) {
    return undefined;
  }
  if (typeof headers.get === 'function') {
    return headers.get(key);
  }
  return (headers as Record<string, unknown>)[key];
};

/** 删除 axios 请求头（兼容 AxiosHeaders） */
const deleteRequestHeader = (headers: InternalAxiosRequestConfig['headers'], key: string) => {
  if (!headers) {
    return;
  }
  if (typeof headers.delete === 'function') {
    headers.delete(key);
    return;
  }
  delete (headers as Record<string, unknown>)[key];
};

let downloadLoadingInstance: LoadingInstance;
// 是否显示重新登录
export const isRelogin = { show: false };
export const globalHeaders = () => {
  const clientRole = getClientRole(useUserStore().roles);
  return {
    Authorization: 'Bearer ' + getToken(),
    clientid: import.meta.env.VITE_APP_CLIENT_ID,
    'Client-Plat': CLIENT_PLAT,
    ...(clientRole ? { 'Client-Role': clientRole } : {})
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

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 对应国际化资源文件后缀
    config.headers['Content-Language'] = getLanguage();
    config.headers['Client-Plat'] = CLIENT_PLAT;

    const headers = config.headers;
    const skipToken = getRequestHeader(headers, 'isToken') === false || getRequestHeader(headers, 'isToken') === 'false';
    // 是否需要防止数据重复提交
    const isRepeatSubmit = getRequestHeader(headers, 'repeatSubmit') === false;
    // 是否需要加密（login 等处传的是 boolean true，需同时兼容字符串）
    const headerIsEncrypt = getRequestHeader(headers, 'isEncrypt');
    const isEncrypt = headerIsEncrypt === true || headerIsEncrypt === 'true';

    if (skipToken) {
      deleteRequestHeader(headers, 'Authorization');
    } else if (getToken()) {
      headers['Authorization'] = 'Bearer ' + getToken(); // 让每个请求携带自定义token 请根据实际情况自行修改
    }

    // 只在接口没有显式设置 Client-Role 时，才根据用户角色自动添加
    const hasClientRole = getRequestHeader(headers, 'Client-Role') || getRequestHeader(headers, 'client-role');
    if (!hasClientRole) {
      const clientRole = getClientRole(useUserStore().roles);
      if (clientRole) {
        headers['Client-Role'] = clientRole;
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
      // FormData 不参与重复提交检测（文件上传场景）
      if (config.data instanceof FormData) {
        // 跳过重复提交检测
      } else {
        // 列表类接口常用 POST + params：比对时须纳入 params，否则 data 为空时连点会被误判为重复提交
        const dataStr = typeof config.data === 'object' ? JSON.stringify(config.data) : String(config.data ?? '');
        const paramsStr = typeof config.params === 'object' ? JSON.stringify(config.params) : String(config.params ?? '');
        const requestObj = {
          url: config.url,
          data: `${dataStr}||${paramsStr}`,
          time: new Date().getTime()
        };
        // 含大体积字段（如 base64 图片/文件）时不写入 sessionStorage，避免超出配额
        const REPEAT_SUBMIT_MAX_DATA_LEN = 8192;
        if (requestObj.data.length <= REPEAT_SUBMIT_MAX_DATA_LEN) {
          try {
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
                return Promise.reject(new Error(message));
              }
              cache.session.setJSON('sessionObj', requestObj);
            }
          } catch (error) {
            console.warn('[request] repeat submit cache skipped:', error);
          }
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
    // 内部控制字段，不传给后端
    INTERNAL_REQUEST_HEADERS.forEach((key) => deleteRequestHeader(headers, key));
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
    // 二进制数据则直接返回
    if (res.request.responseType === 'blob' || res.request.responseType === 'arraybuffer') {
      return res.data;
    }
    const requestUrl = String(res.config?.url || '');
    // 4A loginByCode 由业务自行处理非 200（如带 url 重定向）
    if (requestUrl.includes('/auth/uam/loginByCode')) {
      return Promise.resolve(res.data);
    }
    if (code === 401) {
      // 4A 入口在进系统之前调用，此时没有 token，不能当成登录过期
      if (requestUrl.includes('/auth/uam/entry')) {
        return Promise.resolve(res.data);
      }
      if (isThirdAuthPage()) {
        return Promise.reject('无效的会话，或者会话已过期，请重新登录。');
      }
      // prettier-ignore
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
            // 会话过期重新登录：登出后整页跳转到当前站点根地址（不再进站内 /login）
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
      ElNotification.error({ title: msg });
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
    ElMessage({ message: message, type: 'error', duration: 5 * 1000 });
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
