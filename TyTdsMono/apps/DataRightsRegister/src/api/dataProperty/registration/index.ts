import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DataPropertyOssFileJsonItem } from '@/api/dataProperty/oss';

const BASE_URL = '/data-trade/dataProperty';

/** 分页查询数据资产信息列表 - 请求参数 */
export interface DataPropertyListQuery {
  /** 产权状态：0待审批 1公示中 2异议处理中 3已撤回 4已注销 5已领证 6已驳回 7已过期，空串查全部 */
  propertyStatus?: string;
  /** 申请编号 */
  propertyNo?: string;
  /** 数据名称 */
  dataName?: string;
  /** 登记类型：0首次 1转让 2变更 3续期 4注销 */
  registrationType?: string;
  /** 所属行业 ID */
  industryId?: number | null;
  /** 数据来源 */
  dataSource?: string;
  /** 更新频率 */
  updateFrequency?: string;
  /** 提交开始时间 */
  submitStartTime?: string;
  /** 提交结束时间 */
  submitEndTime?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 列表行（后端 DataPropertyListVo） */
export interface DataPropertyListVo {
  propertyId?: number | string;
  /** 登记单位 */
  applicantName?: string;
  propertyNo?: string;
  dataName?: string;
  industryCode?: string;
  industryText?: string;
  dataSource?: string;
  dataSourceText?: string;
  updateFrequency?: string;
  updateFrequencyText?: string;
  dataVolume?: number | string;
  /** 数据量单位，字典 data_volume_unit */
  dataVolumeUnit?: string;
  /** 数据量单位中文 */
  dataVolumeUnitText?: string;
  registrationType?: string;
  registrationTypeText?: string;
  createTime?: string;
  propertyStatus?: string;
  propertyStatusText?: string;
  /** 持有权：0否 1是；为 1 才可撤回 / 变更 / 转让 / 注销 / 续期 / 删除 */
  ownership?: string;
  /** 转让记录 ID（下载证书 PDF 时使用） */
  propertyTransId?: number | string;
}

/** 分页列表响应 */
export interface DataPropertyListResult {
  total?: number;
  rows?: DataPropertyListVo[];
  code?: number;
  msg?: string;
}

/**
 * 分页查询数据资产信息列表
 */
export const listDataProperty = (data: DataPropertyListQuery): AxiosPromise<DataPropertyListResult> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'post',
    data
  });
};

/** 按登记状态分组统计 - 请求参数（不含分页与状态筛选） */
export type DataPropertyStatusCountQuery = Omit<DataPropertyListQuery, 'pageNum' | 'pageSize' | 'propertyStatus'>;

/** 按登记状态分组统计 - 响应项 */
export interface DataPropertyStatusCountVo {
  /** 产权状态：0待审批 1公示中 2异议处理中 3已撤回 4已注销 5已领证 6已驳回 7已过期 */
  propertyStatus?: string;
  /** 该状态下登记总数 */
  total?: number;
}

export interface DataPropertyStatusCountResult {
  code?: number;
  msg?: string;
  data?: DataPropertyStatusCountVo[];
}

/**
 * 按登记状态分组统计总数
 * POST /data-trade/dataProperty/statusCount
 */
export const countDataPropertyByStatus = (data: DataPropertyStatusCountQuery): AxiosPromise<DataPropertyStatusCountResult> => {
  return request({
    url: `${BASE_URL}/statusCount`,
    method: 'post',
    data
  });
};

/** 新增首次登记 - 请求参数 */
export interface DataPropertyRegisterPayload {
  /** 主键 ID（首次登记重新提交时传入，新建时不传） */
  propertyId?: number | string;
  /** 数据名称 */
  dataName: string;
  /** 所属行业编码，参考 industry_category 表 */
  industryCode: string;
  /** 数据来源：0采集生成 1通过自动化 2协议取得 3衍生创造 */
  dataSource: string;
  /** 更新频率：0按天 1按周 2按月 3按年 4按需 5实时 6其他 */
  updateFrequency: string;
  /** 数据形态 */
  dataFormat: string;
  /** 权利配置说明 */
  powerText: string;
  /** 数据概述 */
  dataText: string;
  /** 地域范围：最后一级区划编码 */
  geographicalScope: string;
  /** 时域范围-开始时间 */
  startTime: string;
  /** 时域范围-结束时间 */
  endTime: string;
  /** 数据量 */
  dataVolume: number;
  /** 数据量单位，字典 data_volume_unit */
  dataVolumeUnit: string;
  /** 限制范围 */
  limitScope: string;
  /** 证明文件 OSS ID */
  ossId: string;
}

/**
 * 新增首次登记
 */
export const registerDataProperty = (data: DataPropertyRegisterPayload) => {
  return request({
    url: `${BASE_URL}/register`,
    method: 'post',
    data
  });
};

/** 撤回或删除数据资产信息 - 请求参数 */
export interface DataPropertyRevokePayload {
  /** 主键 ID */
  propertyId: number | string;
  /** 当前产权状态：0待审批 1公示中 2异议处理中 3已撤回 4已注销 5已领证 6已驳回 7已过期 9待受让方处理 */
  propertyStatus: string;
}

/**
 * 撤回或删除数据资产信息
 * POST /data-trade/dataProperty/revoke
 * 列表页状态 3（删除）、状态 9（撤回）走本接口
 */
export const revokeDataProperty = (data: DataPropertyRevokePayload) => {
  return request({
    url: `${BASE_URL}/revoke`,
    method: 'post',
    data
  });
};

/** 获取详情 - 请求参数 */
export interface DataPropertyInfoQuery {
  propertyId: number | string;
  /** 登记类型：0首次 1转让 2变更 3续期 4注销 */
  registrationType: string;
}

/** 转让登记第三方数据（登记类型为转让登记时返回，接口字段 DataPropertyTransVo） */
export interface DataPropertyTransVo {
  /** 转让记录 id */
  propertyTransId?: number | string;
  /** 第三方申请人名称（受让方） */
  applicantName?: string;
  /** 第三方申请人类型 */
  applicantType?: string;
  /** 第三方申请人证件号码 */
  applicantCertNo?: string;
  /** 第三方申请人联系人 */
  applicantContactName?: string;
  /** 第三方申请人联系电话 */
  applicantPhone?: string;
  /** 第三方申请人联系地址 */
  applicantAddress?: string;
  /** 受让方身份 ID（自然人） */
  identityId?: string;
  /** 转让数据范围 */
  transferScopeOfData?: string;
  /** 转让权利行使范围（若后端返回） */
  transferGeographicalScope?: string;
  geographicalScope?: string;
  /** 持有权：0否 1是 */
  ownership?: string;
  /** 使用权：0否 1是 */
  usageRights?: string;
  /** 经营权：0否 1是 */
  managementRights?: string;
  /** 权利标识 JSON：{"ownership":"0","usageRights":"1","managementRights":"1"}，1 表示具备该权利 */
  typeInfo?: string;
  /** 补充约定说明 */
  remark?: string;
  startTime?: string;
  endTime?: string;
  certStartTime?: string;
  certEndTime?: string;
  /** 受让方证明文件回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** 其他文件 OSS ID */
  otherOssId?: string;
  /** 其他文件回显列表 */
  otherFileJson?: DataPropertyOssFileJsonItem[];
  ossId?: string;
  fileUrl?: string;
}

/**
 * 归一化转让第三方数据（文档标注为对象，描述为列表，兼容两种返回）
 */
export const resolveDataPropertyTransVo = (vo?: DataPropertyTransVo | DataPropertyTransVo[] | null): DataPropertyTransVo => {
  if (!vo) return {};
  if (Array.isArray(vo)) return vo[0] || {};
  return vo;
};

/** 变更记录 */
export interface DataPropertyChangeVo {
  changeId?: number | string;
  propertyId?: number | string;
  dataName?: string;
  industryCode?: string;
  industryText?: string;
  dataSource?: string;
  dataSourceText?: string;
  updateFrequency?: string;
  updateFrequencyText?: string;
  dataVolume?: number | string;
  /** 数据量单位，字典 data_volume_unit */
  dataVolumeUnit?: string;
  /** 数据量单位中文 */
  dataVolumeUnitText?: string;
  registrationType?: string;
  registrationTypeText?: string;
  dataFormat?: string;
  powerText?: string;
  dataText?: string;
  /** 地域范围：最后一级区划编码 */
  geographicalScope?: string;
  /** 地域范围中文，如山西省太原市小店区 */
  geographicalScopeDetail?: string;
  limitScope?: string;
  /** @deprecated 兼容旧字段，优先使用 fileJson */
  fileUrl?: string;
  /** 证明文件回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  startTime?: string;
  endTime?: string;
  certStartTime?: string;
  certEndTime?: string;
  applicantName?: string;
  applicantType?: string;
  applicantCertNo?: string;
  applicantContactName?: string;
  applicantPhone?: string;
  applicantAddress?: string;
  createTime?: string;
}

/** 数据资产详情 */
export interface DataPropertyVo {
  propertyId?: number | string;
  propertyNo?: string;
  dataName?: string;
  industryCode?: string;
  industryText?: string;
  /** 所属行业 ID，重新提交时使用 */
  industry?: number | string;
  industryId?: number | string;
  dataSource?: string;
  dataSourceText?: string;
  updateFrequency?: string;
  updateFrequencyText?: string;
  dataVolume?: number | string;
  /** 数据量单位，字典 data_volume_unit */
  dataVolumeUnit?: string;
  /** 数据量单位中文 */
  dataVolumeUnitText?: string;
  registrationType?: string;
  registrationTypeText?: string;
  dataFormat?: string;
  powerText?: string;
  dataText?: string;
  /** 地域范围：最后一级区划编码 */
  geographicalScope?: string;
  /** 地域范围中文，如山西省太原市小店区 */
  geographicalScopeDetail?: string;
  limitScope?: string;
  /** 证明文件访问地址（展示用，兼容旧字段） */
  fileUrl?: string;
  /** 证明文件 OSS ID（兼容旧字段） */
  ossId?: string;
  /** 证明文件回显列表 */
  fileJson?: DataPropertyOssFileJsonItem[];
  /** 其他证明文件 OSS ID */
  otherOssId?: string;
  /** 其他证明文件回显列表 */
  otherFileJson?: DataPropertyOssFileJsonItem[];
  /** 转让方证明文件 OSS ID（转让登记） */
  transOssId?: string;
  /** 转让方证明文件回显列表（转让登记申请表） */
  transFileJson?: DataPropertyOssFileJsonItem[];
  /** 转让方其他证明文件回显列表 */
  transOtherFileJson?: DataPropertyOssFileJsonItem[];
  startTime?: string;
  endTime?: string;
  certStartTime?: string;
  certEndTime?: string;
  propertyStatus?: string;
  propertyStatusText?: string;
  applicantName?: string;
  applicantType?: string;
  applicantCertNo?: string;
  applicantContactName?: string;
  applicantPhone?: string;
  applicantAddress?: string;
  /** 原产权 ID（转让登记） */
  oldPropertyId?: number | string;
  /** 持有权：0否 1是 */
  ownership?: string;
  /** 使用权：0否 1是 */
  usageRights?: string;
  /** 经营权：0否 1是 */
  managementRights?: string;
  /** 权利标识 JSON：{"ownership":"0","usageRights":"1","managementRights":"1"}，1 表示具备该权利 */
  typeInfo?: string;
  /** 转让记录 ID（下载 / 预览证书 PDF 时使用） */
  propertyTransId?: number | string;
  /** 转让数据范围（兼容；优先 dataPropertyTransVo.transferScopeOfData） */
  transferScopeOfData?: string;
  /** 转让权利行使范围 */
  transferGeographicalScope?: string;
  /** 续期/注销事由（后端字段 remark；兼容旧字段）；转让登记为补充约定说明 */
  remark?: string;
  /** 申请续期时间 */
  renewTime?: string;
  renewalRemark?: string;
  logoutRemark?: string;
  createDept?: string;
  createTime?: string;
  /** 最新变更快照（变更前信息）；变更后字段在详情根对象 */
  latestChange?: DataPropertyChangeVo | null;
  /** 转让登记第三方数据（登记类型为转让登记时返回） */
  dataPropertyTransVo?: DataPropertyTransVo | DataPropertyTransVo[] | null;
}

export interface DataPropertyInfoResult {
  code?: number;
  msg?: string;
  data?: DataPropertyVo;
}

/**
 * 获取数据资产信息详细信息
 */
export const getDataPropertyInfo = (data: DataPropertyInfoQuery): AxiosPromise<DataPropertyInfoResult> => {
  return request({
    url: `${BASE_URL}/getInfo`,
    method: 'post',
    data
  });
};

/** 获取详情状态信息 - 请求参数 */
export interface DataPropertyStatusInfoQuery {
  propertyId: number | string;
}

/** 详情顶部流程/状态信息（后端 getStatusInfo） */
export interface DataPropertyStatusInfoVo {
  propertyId?: number | string;
  propertyNo?: string;
  dataName?: string;
  /** 提交申请时间 */
  submitTime?: string;
  /** 审批时间 */
  approveTime?: string;
  /** 审批结束/发证等相关时间 */
  approveEndTime?: string | null;
  /** 公示开始时间 */
  publicityStartTime?: string | null;
  /** 公示结束时间（若后端返回） */
  publicityEndTime?: string | null;
  /** 产权状态：0待审批 1公示中 2异议处理中 3已撤回 4已注销 5已领证 6已驳回 7已过期 */
  propertyStatus?: string | null;
  /** 产权状态中文 */
  propertyStatusText?: string | null;
  /** 驳回原因（若后端返回） */
  rejectReason?: string | null;
  /** 审批意见 / 驳回原因（兼容字段） */
  approveRemark?: string | null;
  /** 撤回操作人（若后端返回） */
  operator?: string | null;
  operatorName?: string | null;
  /** 更新时间（已作废等场景） */
  updateTime?: string | null;
}

export interface DataPropertyStatusInfoResult {
  code?: number;
  msg?: string;
  data?: DataPropertyStatusInfoVo;
}

/**
 * 获取数据资产详情状态信息（顶部流程步骤）
 */
export const getDataPropertyStatusInfo = (data: DataPropertyStatusInfoQuery): AxiosPromise<DataPropertyStatusInfoResult> => {
  return request({
    url: `${BASE_URL}/getStatusInfo`,
    method: 'post',
    data
  });
};

/** 重新提交数据资产信息 - 请求参数 */
export interface DataPropertyResubmitPayload {
  propertyId?: number | string;
  dataName: string;
  /** 所属行业 ID */
  industry: number;
  dataSource: string;
  updateFrequency: string;
  dataFormat: string;
  powerText: string;
  dataText: string;
  /** 地域范围：最后一级区划编码 */
  geographicalScope: string;
  startTime: string;
  endTime: string;
  dataVolume: number;
  /** 数据量单位，字典 data_volume_unit */
  dataVolumeUnit: string;
  limitScope: string;
  ossId: string;
}

/**
 * 重新提交数据资产信息
 */
export const resubmitDataProperty = (data: DataPropertyResubmitPayload) => {
  return request({
    url: `${BASE_URL}/resubmit`,
    method: 'post',
    data
  });
};

/** 变更登记提交 - 请求参数（DataPropertyChangeBo） */
export interface DataPropertyChangePayload {
  /** 产权 ID（主键） */
  propertyId: number | string;
  /** 是否重新提交：重新提交 true，普通变更/续期/注销 false；首次登记不传此字段 */
  resubmitFlag?: boolean;
  dataName?: string;
  industryCode?: string;
  /** 数据来源：0采集生成 1通过自动化 2协议取得 3衍生创造 */
  dataSource?: string;
  /** 更新频率：0按天 1按周 2按月 3按年 4按需 5实时 6其他 */
  updateFrequency?: string;
  dataVolume?: number;
  /** 数据量单位，字典 data_volume_unit */
  dataVolumeUnit?: string;
  dataFormat?: string;
  powerText?: string;
  dataText?: string;
  /** 地域范围：最后一级区划编码 */
  geographicalScope?: string;
  limitScope?: string;
  /** 证明文件 OSS ID */
  ossId?: string;
  startTime?: string;
  endTime?: string;
  applicantName?: string;
  applicantType?: string;
  applicantCertNo?: string;
  applicantContactName?: string;
  applicantPhone?: string;
  applicantAddress?: string;
}

/**
 * 变更登记提交
 */
export const changeDataPropertyRegister = (data: DataPropertyChangePayload) => {
  return request({
    url: `${BASE_URL}/changeRegister`,
    method: 'post',
    data
  });
};

/** 注销/续期登记提交 - 请求参数（DataPropertyCancelBo，续期复用） */
export interface DataPropertyCancelPayload {
  /** 产权 ID（主键） */
  propertyId: number | string;
  /** 是否重新提交：重新提交 true，普通续期/注销 false */
  resubmitFlag?: boolean;
  applicantName?: string;
  applicantType?: string;
  applicantCertNo?: string;
  applicantContactName?: string;
  applicantPhone?: string;
  applicantAddress?: string;
  /** 注销事由 / 续期事由 */
  remark?: string;
  /** 申请续期时间 */
  renewTime?: string;
}

/**
 * 注销登记提交
 */
export const cancelDataPropertyRegister = (data: DataPropertyCancelPayload) => {
  return request({
    url: `${BASE_URL}/cancelRegister`,
    method: 'post',
    data
  });
};

/**
 * 续期登记提交
 */
export const renewDataPropertyRegister = (data: DataPropertyCancelPayload) => {
  return request({
    url: `${BASE_URL}/renewRegister`,
    method: 'post',
    data
  });
};

/** 转让登记提交 - 请求参数（DataPropertyTransferBo） */
export interface DataPropertyTransferPayload {
  /** 产权 ID：首次转让传原已颁证记录，重新提交传当前转让申请 ID */
  propertyId: number | string;
  /** 转让方名称 */
  applicantName: string;
  /** 转让方类型 */
  applicantType: string;
  /** 转让方证件号码 */
  applicantCertNo: string;
  /** 转让方联系人 */
  applicantContactName: string;
  /** 转让方联系电话 */
  applicantPhone: string;
  /** 转让方联系地址 */
  applicantAddress: string;
  /** 受让方名称 */
  otherApplicantName: string;
  /** 受让方类型 */
  otherApplicantType: string;
  /** 受让方证件号码 */
  otherApplicantCertNo: string;
  /** 受让方联系人 */
  otherApplicantContactName: string;
  /** 受让方联系电话 */
  otherApplicantPhone: string;
  /** 受让方联系地址 */
  otherApplicantAddress: string;
  /** 受让方企业社会信用代码 */
  otherCreditCode: string;
  /** 受让方身份 ID（自然人时传列表返回的 identityId） */
  identityId?: string;
  /** 补充约定说明 */
  remark?: string;
  /** 转让数据范围 */
  transferScopeOfData: string;
  /** 转让权利行使范围 */
  transferGeographicalScope: string;
  /** 转让登记申请表 ossId */
  ossId: string;
  /** 其他文件 ossId */
  otherOssId?: string;
  /** 转让方持有权：0否 1是 */
  ownership: string;
  /** 转让方使用权：0否 1是 */
  usageRights: string;
  /** 转让方经营权：0否 1是 */
  managementRights: string;
}

/**
 * 转让登记提交
 */
export const transferDataPropertyRegister = (data: DataPropertyTransferPayload) => {
  return request({
    url: `${BASE_URL}/transferRegister`,
    method: 'post',
    data
  });
};

/** 制单校验 - 请求参数 */
export interface DataPropertyCheckSubmitQuery {
  /** 产权主键 ID */
  propertyId: number | string;
}

/**
 * 制单校验
 * 查询是否存在 oldPropertyId 等于当前 propertyId，且产权状态为待审批(0) / 公示中(1) / 异议处理中(2) 的记录。
 * 存在则抛出业务异常阻止提交；通过则返回成功。
 */
export const checkDataPropertySubmit = (data: DataPropertyCheckSubmitQuery) => {
  return request({
    url: `${BASE_URL}/checkSubmit`,
    method: 'post',
    data
  });
};

/** 查询转让登记页面数据 - 请求参数 */
export interface TransferRegisterPageQuery {
  propertyId: number | string;
}

/** 转让登记页面数据（转让方及当前权利标识） */
export interface TransferRegisterPageVo {
  dataName?: string;
  applicantName?: string;
  applicantType?: string;
  applicantCertNo?: string;
  applicantContactName?: string;
  applicantPhone?: string;
  applicantAddress?: string;
  /** 持有权：0否 1是 */
  ownership?: string;
  /** 使用权：0否 1是 */
  usageRights?: string;
  /** 经营权：0否 1是 */
  managementRights?: string;
}

export interface TransferRegisterPageResult {
  code?: number;
  msg?: string;
  data?: TransferRegisterPageVo;
}

/**
 * 查询转让登记页面数据（转让方信息、当前权利标识）
 */
export const getTransferRegisterPage = (data: TransferRegisterPageQuery): AxiosPromise<TransferRegisterPageResult> => {
  return request({
    url: `${BASE_URL}/transferRegister/getInfo`,
    method: 'post',
    data
  });
};

/** 分页查询受让人 - 请求参数 */
export interface TransfereeListQuery {
  /** 企业类型（字典 dt_org_type） */
  orgType?: string;
  /** 企业名称，模糊查询 */
  applicantName?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 受让人列表项（来源已认证企业，以后端实际返回为准） */
export interface TransfereeListVo {
  /** 企业类型，对应 dt_org_type */
  applicantType?: string;
  /** 企业名称 */
  applicantName?: string;
  /** 证件号码 / 统一社会信用代码 */
  applicantCertNo?: string;
  /** 联系人 */
  applicantContactName?: string;
  /** 联系地址 */
  applicantAddress?: string;
  /** 联系电话 */
  applicantPhone?: string;
  /** 企业统一社会信用代码 */
  creditCode?: string;
  /** 身份 ID（自然人场景提交转让登记时需带回） */
  identityId?: string;
}

export interface TransfereeListResult {
  total?: number;
  rows?: TransfereeListVo[];
  code?: number;
  msg?: string;
}

/**
 * 分页查询受让人数据列表
 * 查询类接口关闭防重复提交，避免远程搜索短时间同参请求被拦截
 */
export const listTransferee = (data: TransfereeListQuery): AxiosPromise<TransfereeListResult> => {
  return request({
    url: `${BASE_URL}/transferee/list`,
    method: 'post',
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/** 受让方更新文件记录 - 请求参数（TransfereeUpdateFileBo） */
export interface TransfereeUpdateFilePayload {
  /** 数据资产 ID（必填） */
  propertyId: number | string;
  /** 转让登记表文件 ID */
  ossId?: string;
  /** 其他文件 ID */
  otherOssId?: string;
}

/**
 * 受让方更新文件记录
 * 根据当前登录用户与 propertyId 更新 DataPropertyTrans 的 ossId、otherOssId
 */
export const updateTransfereeFile = (data: TransfereeUpdateFilePayload) => {
  return request({
    url: `${BASE_URL}/transferee/updateFile`,
    method: 'post',
    data
  });
};

/** 获取已颁证、已过期、已注销详情关联数据 - 请求参数 */
export interface DataPropertyCertificateDetailQuery {
  propertyId: number | string;
}

/**
 * 获取已颁证、已过期、已注销详情关联数据
 */
export const getDataPropertyCertificateDetail = (data: DataPropertyCertificateDetailQuery) => {
  return request({
    url: `${BASE_URL}/getCertificateDetail`,
    method: 'post',
    data
  });
};

/** 已颁证、已过期、已注销详情关联数据 */
export interface CertificateDetailVo {
  /** 产权ID */
  propertyId?: number | string;
  /** 产权状态 */
  propertyStatus?: string;
  /** 产权状态（中文） */
  propertyStatusText?: string;
  /** 证书ID */
  certificateId?: number | string;
  /** 证书编号 */
  certificateNo?: string;
  /** 证书开始时间 */
  certStartTime?: string;
  /** 证书过期时间 */
  certEndTime?: string;
  /** 长期有效标识：0短期 1长期 */
  longTermFlag?: string;
  /** 长期有效标识（中文） */
  longTermFlagText?: string;
  /** 证书状态：0有效 1已过期 2已注销 */
  certificateStatus?: string;
  /** 证书状态（中文） */
  certificateStatusText?: string;
  /** 证书文件URL */
  fileUrl?: string;
  /** 转让记录 ID（下载 / 预览证书 PDF 时使用） */
  propertyTransId?: number | string;
  /** 备注 */
  remark?: string;
  /** 更新时间（已注销场景用作吊销时间） */
  updateTime?: string;
}

export interface CertificateDetailResult {
  code?: number;
  msg?: string;
  data?: CertificateDetailVo;
}

/** 获取已驳回、已撤回详情关联数据 - 请求参数 */
export interface DataPropertyRejectedDetailQuery {
  /** 产权主键 ID */
  propertyId: number | string;
  /** 产权状态：3已撤回 6已驳回 */
  propertyStatus: '3' | '6' | string;
}

/** 已驳回 / 已撤回关联数据（DataPropertyRejectedVo） */
export interface DataPropertyRejectedVo {
  /** 审批人昵称 */
  nickName?: string;
  /** 审批时间 */
  updateTime?: string;
  /** 审批意见 */
  message?: string;
}

export interface DataPropertyRejectedDetailResult {
  code?: number;
  msg?: string;
  data?: DataPropertyRejectedVo;
}

/**
 * 获取已驳回、已撤回详情关联数据
 * propertyStatus=3 时查 instanceStatus=3；propertyStatus=6 时查 instanceStatus=2
 */
export const getDataPropertyRejectedDetail = (data: DataPropertyRejectedDetailQuery) => {
  return request({
    url: `${BASE_URL}/getRejectedDetail`,
    method: 'post',
    data
  });
};
