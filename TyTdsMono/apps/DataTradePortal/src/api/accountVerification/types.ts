/**
 * 标题：      types.ts
 * 功能：      门户主体认证状态类型（仅 /user/status）
 * 说明：      与数据交易平台 enrollType 约定一致；门户不落地认证表单，仅用于登录后分流跳转平台
 * 开发信息：   Created by 郭旭东 2026-09-04
 */

/** 用户认证状态 enrollType（GET /user/status → data.enrollType） */
export type EnrollTypeValue = '0' | '1' | '2' | '3' | 0 | 1 | 2 | 3;

export type EnrollType = '0' | '1' | '2' | '3';

export const ENROLL_TYPE = {
  APPROVED: '0',
  PENDING: '1',
  UNVERIFIED: '2',
  REJECTED: '3'
} as const satisfies Record<string, EnrollType>;

/** GET /user/status 响应 */
export interface UserVerificationStatusVO {
  userId: number;
  userType: string;
  nickName: string;
  userName: string;
  email: string;
  avatar: number;
  enrollType: EnrollTypeValue;
}

export const normalizeEnrollType = (value: EnrollTypeValue | undefined | null): EnrollType => {
  const normalized = String(value ?? ENROLL_TYPE.UNVERIFIED) as EnrollType;
  if (normalized === ENROLL_TYPE.APPROVED || normalized === ENROLL_TYPE.PENDING || normalized === ENROLL_TYPE.REJECTED) {
    return normalized;
  }
  return ENROLL_TYPE.UNVERIFIED;
};

/** enrollType 是否为认证账号（非 0） */
export const isVerificationEnrollType = (enrollType: EnrollTypeValue | undefined | null): boolean => {
  return normalizeEnrollType(enrollType) !== ENROLL_TYPE.APPROVED;
};
