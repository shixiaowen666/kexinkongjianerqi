/**
 * 标题：      user.ts
 * 功能：      用户登录态 Store
 * 说明：      token / 用户信息；clearSession 供 SSO 入站换票等场景
 * 修改记录：
 *   - 2026-09-11：新增 clearSession，oauthLoading 换票前清理本地会话
 */
import { to } from 'await-to-js';
import { getToken, removeToken, setToken } from '@/utils/auth';
import { login as loginApi, logout as logoutApi, getInfo as getUserInfo } from '@/api/login';
import { LoginData } from '@/api/types';
import defAva from '@/assets/images/profile.jpg';
import { defineStore } from 'pinia';
import { ref } from 'vue';

const USER_INFO_STORAGE_KEY = 'userInfo';

export const useUserStore = defineStore('user', () => {
  const token = ref(getToken());
  const name = ref('');
  const nickname = ref('');
  const userId = ref<string | number>('');
  const tenantId = ref<string>('');
  const avatar = ref('');
  const roles = ref<Array<string>>([]); // 用户角色编码集合 → 判断路由权限
  const permissions = ref<Array<string>>([]); // 用户权限编码集合 → 判断按钮权限

  /**
   * 登录
   * @param userInfo
   * @returns
   */
  const login = async (userInfo: LoginData): Promise<void> => {
    const [err, res] = await to(loginApi(userInfo));
    if (res) {
      const data = res.data;
      setToken(data.access_token);
      token.value = data.access_token;
      return Promise.resolve();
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
      localStorage.setItem(
        USER_INFO_STORAGE_KEY,
        JSON.stringify({
          userId: user.userId,
          identityId: user.identityId
        })
      );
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
   * SSO 入站换票前、会话异常等场景使用
   */
  const clearSession = () => {
    token.value = '';
    name.value = '';
    nickname.value = '';
    userId.value = '';
    tenantId.value = '';
    avatar.value = '';
    roles.value = [];
    permissions.value = [];
    localStorage.removeItem(USER_INFO_STORAGE_KEY);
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
    roles,
    permissions,
    login,
    getInfo,
    logout,
    clearSession,
    setAvatar
  };
});
