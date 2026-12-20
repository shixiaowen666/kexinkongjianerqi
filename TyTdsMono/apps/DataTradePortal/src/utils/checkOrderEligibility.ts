/**
 * 标题：      checkOrderEligibility.ts
 * 功能：      买方类操作（下单 / 申请体验 / 发布需求）前置校验：认证状态与买方身份统一弹窗引导
 * 说明：      先按 GET /user/status 的 enrollType 判断是否需身份认证，再校验买方业务身份；
 *             两种拦截各对应一个带操作按钮的提示弹窗（去认证 / 去开通），跳转动作集中在本工具维护。
 *             返回 true 才允许继续下单，调用方无需再重复处理弹窗与跳转。
 * 当前版本：   1.1
 * 创建人：     沈鑫
 * 创建信息：   Created on 2026-12-11
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-12-11：创建：抽取门户下单前「认证状态 + 买方身份」统一校验弹窗与跳转工具；支持传入操作名称（下单 / 申请体验 / 发布需求）生成场景化提示文案
 *   -  2026-12-16：提示弹窗右上角展示关闭按钮，点关闭同样不触发跳转
 */
import { ElMessage, ElMessageBox } from 'element-plus';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { useUserStore } from '@/store/modules/user';
import { getToken } from '@/utils/auth';
import { redirectToUamLogin } from '@/utils/request';
import { jumpToPlatformAuth } from '@/utils/jumpToPlatformAuth';
import { jumpToDataTradePlatform } from '@/utils/jumpToDataTradePlatform';
import { needsAccountVerification, syncSubjectIdentityStatus } from '@/utils/subjectIdentity';

/** 提示弹窗标题（沿用门户业务提示文案） */
const DIALOG_TITLE = '提示';

/**
 * 展示带单一操作按钮和右上角关闭按钮的提示弹窗，用户点击操作按钮后执行跳转
 * @param message 提示文案
 * @param confirmText 操作按钮文案（去认证 / 去开通）
 * @param onConfirm 点击按钮后的跳转动作
 */
const showActionDialog = async (message: string, confirmText: string, onConfirm: () => Promise<unknown>) => {
  try {
    await ElMessageBox.alert(message, DIALOG_TITLE, {
      confirmButtonText: confirmText,
      // 右上角显示关闭按钮，用户可直接关闭弹窗放弃操作
      showClose: true,
      type: 'warning'
    });
  } catch {
    // 用户关闭弹窗（右上角关闭 / ESC / 遮罩点击）：不跳转，直接结束本次操作
    return;
  }
  await onConfirm();
};

/**
 * 下单 / 申请体验 / 发布需求等买方前置操作校验：未登录跳 4A；未完成认证引导去认证；已认证但无买方身份引导去开通。
 * @param action 操作名称，用于生成场景化提示文案，默认「下单」
 * @returns true 表示校验通过可继续操作；false 表示已弹窗 / 跳转，调用方应终止
 */
export const checkOrderEligibility = async (action: string = '下单'): Promise<boolean> => {
  // 门户首页为公开页，未登录不能按「无买方身份」处理，先走 4A 登录
  if (!getToken()) {
    ElMessage.warning('请先登录');
    await redirectToUamLogin();
    return false;
  }

  // 认证状态以 GET /user/status 为准；未同步过时先拉取，避免沿用缓存误判
  if (!useSubjectIdentityStore().statusLoaded) {
    await syncSubjectIdentityStatus();
  }

  // enrollType 1 审核中 / 2 未认证 / 3 驳回：统一按未完成身份认证处理
  if (needsAccountVerification()) {
    await showActionDialog(`您当前账号未完成身份认证，无法${action}。请完成身份认证后继续操作`, '去认证', jumpToPlatformAuth);
    return false;
  }

  // 已完成认证（enrollType = 0）但无买方业务身份
  if (!useUserStore().roles.includes('BuyerUser')) {
    await showActionDialog(`您当前账号无买方身份，无法${action}，请开通身份后继续操作`, '去开通', jumpToDataTradePlatform);
    return false;
  }

  return true;
};
