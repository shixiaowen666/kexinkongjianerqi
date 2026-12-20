import { to } from 'await-to-js';
import { getToken, removeToken, setToken } from '@/utils/auth';
import { login as loginApi, logout as logoutApi, getInfo as getUserInfo } from '@/api/login';
import { LoginData, LoginResult } from '@/api/types';
import defAva from '@/assets/images/profile.jpg';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useSpaceStore } from '@/store/modules/space';

export const useUserStore = defineStore('user', () => {
  const token = ref(getToken());
  const name = ref('');
  const nickname = ref('');
  const userId = ref<string | number>('');
  const tenantId = ref<string>('');
  const avatar = ref('');
  const roles = ref<Array<string>>([]); // 用户角色编码集合 → 判断路由权限
  const permissions = ref<Array<string>>([]); // 用户权限编码集合 → 判断按钮权限
  const roleName = ref(''); // 阶段 2：顶栏「当前角色：xxx」展示用（取第一个角色名）
  const deptName = ref('');

  /**
   * 登录
   * @param userInfo
   * @returns 登录接口 data（含 isAgent 等），供登录页判断是否弹出经办人选择（一期登录逻辑）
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
      roleName.value = (user as any).roles?.[0]?.roleName || '';
      deptName.value = (user as any).deptName || (user as any).dept?.deptName || '';
      avatar.value = profile;
      userId.value = user.userId;
      tenantId.value = user.tenantId;
      return Promise.resolve();
    }
    return Promise.reject(err);
  };

  /**
   * 仅清理本地登录态（不请求 logout 接口）——对应一期门户 clearSession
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
    roleName.value = '';
    deptName.value = '';
    removeToken();
    // 二期：清空当前子空间上下文，避免切换账号后沿用旧 X-Space-Id
    useSpaceStore().reset();
  };

  // 注销
  const logout = async (): Promise<void> => {
    await logoutApi();
    clearSession();
  };

  const setAvatar = (value: string) => {
    avatar.value = value;
  };

  return {
    userId,
    tenantId,
    token,
    nickname,
    avatar,
    roles,
    permissions,
    roleName,
    deptName,
    login,
    getInfo,
    logout,
    clearSession,
    setAvatar
  };
});
