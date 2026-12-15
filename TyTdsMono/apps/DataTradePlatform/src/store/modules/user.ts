import { to } from 'await-to-js';
import { getToken, removeToken, setToken } from '@/utils/auth';
import { login as loginApi, logout as logoutApi, getInfo as getUserInfo } from '@/api/login';
import { LoginData, LoginResult, LoginUserAgentItem } from '@/api/types';
import defAva from '@/assets/images/profile.jpg';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';

export const useUserStore = defineStore('user', () => {
  const token = ref(getToken());
  const name = ref('');
  const nickname = ref('');
  const userId = ref<string | number>('');
  const tenantId = ref<string>('');
  const avatar = ref('');
  const phonenumber = ref('');
  const roles = ref<Array<string>>([]); // 用户角色编码集合 → 判断路由权限
  const permissions = ref<Array<string>>([]); // 用户权限编码集合 → 判断按钮权限
  /** getInfo：是否经办人登录 */
  const isAgentLogin = ref(false);
  /** getInfo：经办人列表（取 [0].menuPerms 做权限判断） */
  const loginUserAgentList = ref<LoginUserAgentItem[]>([]);

  /**
   * 登录
   * @param userInfo
   * @returns 登录接口 data（含 isAgent 等），供登录页判断是否弹出经办人选择
   */
  const login = async (userInfo: LoginData): Promise<LoginResult> => {
    const [err, res] = await to(loginApi(userInfo));
    if (res) {
      const data = res.data;
      setToken(data.access_token);
      token.value = data.access_token;
      return Promise.resolve(data);
    }
    return Promise.reject(err);
  };

  // 获取用户信息
  const getInfo = async (): Promise<void> => {
    const [err, res] = await to(getUserInfo());
    if (res) {
      const data = res.data;
      const user = data.user;
      const profile = user.avatar == '' || user.avatar == null ? defAva : user.avatar;

      if (data.roles && data.roles.length > 0) {
        // 验证返回的roles是否是一个非空数组
        roles.value = data.roles;
        permissions.value = data.permissions;
      } else {
        roles.value = ['ROLE_DEFAULT'];
      }
      name.value = user.userName;
      nickname.value = user.nickName;
      avatar.value = profile;
      userId.value = user.userId;
      tenantId.value = user.tenantId;
      phonenumber.value = user.phonenumber || '';
      isAgentLogin.value = !!data.isAgentLogin;
      loginUserAgentList.value = data.loginUserAgentList || [];
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  // 注销
  const logout = async (): Promise<void> => {
    await logoutApi();
    clearSession();
  };

  /**
   * 仅清理本地登录态（不请求 logout 接口）
   * 经办人弹窗关闭等未完成登录分流的场景使用
   */
  const clearSession = () => {
    token.value = '';
    name.value = '';
    nickname.value = '';
    userId.value = '';
    tenantId.value = '';
    avatar.value = '';
    phonenumber.value = '';
    roles.value = [];
    permissions.value = [];
    isAgentLogin.value = false;
    loginUserAgentList.value = [];
    useSubjectIdentityStore().reset();
    removeToken();
  };

  const setAvatar = (value: string) => {
    avatar.value = value;
  };

  return {
    userId,
    tenantId,
    token,
    userName: name,
    nickname,
    avatar,
    phonenumber,
    roles,
    permissions,
    isAgentLogin,
    loginUserAgentList,
    login,
    getInfo,
    logout,
    clearSession,
    setAvatar
  };
});
