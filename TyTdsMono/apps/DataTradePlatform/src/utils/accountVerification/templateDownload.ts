/**
 * 标题：      templateDownload.ts
 * 功能：      官网已启用模版 / 协议文件查询与认证指南下载
 * 说明：
 *   认证指南：GET /data-trade/dataTradeWebsite/templates（status=1 + configFileType 2/3/4）
 *   用户服务协议：GET /data-trade/dataTradeWebsite/agreements（status=1 + configFileType=1）
 *   解析 ossId 后分别走公共 OSS 下载或 FileViewer 预览。
 * 使用页面：  登录页用户服务协议预览；企业/个人身份认证步骤、我的身份开通提供方等「认证指南模板下载」
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 修改记录：
 *   - 2026-09-23：改为 templates 接口 + ossId 下载，不再使用本地静态 docx (修改人：郭旭东)
 *   - 2026-09-24：抽取 fetchEnabledWebsiteTemplate，支持协议预览 (修改人：郭旭东)
 *   - 2026-09-29：认证指南走 templates，协议单独走 agreements (修改人：郭旭东)
 */
import { ElMessage } from 'element-plus';
import { listDataTradeWebsiteAgreements, listDataTradeWebsiteTemplates } from '@/api/accountVerification';
import type { DataTradeWebsiteGuideConfigFileType, DataTradeWebsiteTemplateVO } from '@/api/accountVerification/types';
import download from '@/plugins/download';

/**
 * 认证指南模版类型
 * - consumer：需方/使用方（含个人认证）
 * - provider：供方/提供方
 * - service_provider：数商/服务商
 */
export type VerificationGuideTemplateType = 'consumer' | 'provider' | 'service_provider';

/** 用户服务协议 configFileType（agreements 接口） */
export const USER_AGREEMENT_CONFIG_FILE_TYPE = 1;

/** 前端指南类型 → templates 接口 configFileType */
const GUIDE_CONFIG_FILE_TYPE: Record<VerificationGuideTemplateType, DataTradeWebsiteGuideConfigFileType> = {
  consumer: 2,
  provider: 3,
  service_provider: 4
};

/** 已启用文件解析结果（预览 / 下载共用） */
export interface EnabledWebsiteTemplateFile {
  ossId: string;
  fileName: string;
}

/**
 * 从列表中解析可用的文件信息（优先顶层 ossId，其次 file.ossId）
 * @param list 接口返回数组
 * @param configFileType 目标配置文件类型
 */
export const resolveTemplateFile = (
  list: DataTradeWebsiteTemplateVO[],
  configFileType: number
): EnabledWebsiteTemplateFile | undefined => {
  const matched = list.find((item) => Number(item.configFileType) === configFileType) ?? list[0];
  const ossId = matched?.ossId || matched?.file?.ossId;
  if (ossId == null || String(ossId).trim() === '') {
    return undefined;
  }
  const fileName = matched?.fileName || matched?.ossIdFileName || matched?.file?.name || '';
  return {
    ossId: String(ossId),
    fileName: String(fileName).trim()
  };
};

/**
 * 查询已启用认证指南等业务模版（templates）
 * @param configFileType 2 使用方 / 3 提供方 / 4 服务商
 */
export const fetchEnabledWebsiteTemplate = async (
  configFileType: number
): Promise<EnabledWebsiteTemplateFile | undefined> => {
  const res = (await listDataTradeWebsiteTemplates({ status: 1, configFileType })) as {
    data?: DataTradeWebsiteTemplateVO[];
  };
  const list = Array.isArray(res?.data) ? res.data : [];
  return resolveTemplateFile(list, configFileType);
};

/**
 * 查询已启用协议文件（agreements）
 * @param configFileType 1 用户服务协议 / 2 数据产品交易协议
 */
export const fetchEnabledWebsiteAgreement = async (
  configFileType: number
): Promise<EnabledWebsiteTemplateFile | undefined> => {
  const res = (await listDataTradeWebsiteAgreements({ status: 1, configFileType })) as {
    data?: DataTradeWebsiteTemplateVO[];
  };
  const list = Array.isArray(res?.data) ? res.data : [];
  return resolveTemplateFile(list, configFileType);
};

/**
 * 按类型下载认证指南模版
 * 失败时 ElMessage 提示，不向外抛错
 * @param type 使用方 / 提供方 / 服务商
 */
export const handleTemplateDownload = async (type: VerificationGuideTemplateType) => {
  const configFileType = GUIDE_CONFIG_FILE_TYPE[type];
  try {
    const file = await fetchEnabledWebsiteTemplate(configFileType);
    if (!file) {
      ElMessage.warning('暂无可用的认证指南模版');
      return;
    }
    await download.oss(file.ossId);
  } catch {
    // 列表失败由请求拦截器提示；OSS 下载失败由 download.oss 提示
  }
};
