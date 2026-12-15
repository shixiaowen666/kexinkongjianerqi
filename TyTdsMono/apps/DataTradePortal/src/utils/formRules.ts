/*
 * 标题：      formRules.ts
 * 功能：      门户表单 Element Plus 校验规则工厂
 * 说明：      与数据交易平台注册页邮箱规则对齐：可选填写，禁止汉字并校验格式
 * 版本：      1.0.0
 * 创建人：    郭旭东
 * 创建时间：  2026-09-13
 * 修改记录：
 *   - 2026-09-13：新增可选邮箱校验 createOptionalEmailRules
 */

import type { FormItemRule } from 'element-plus';

/** 汉字，邮箱不允许出现（与交易平台一致） */
const CHINESE_CHAR_PATTERN = /[\u4e00-\u9fff]/;

/** 邮箱格式（与交易平台一致；汉字另由 CHINESE_CHAR_PATTERN 拦截） */
const EMAIL_FORMAT_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 电子邮箱校验：非必填；填写时禁止汉字，并校验邮箱格式
 */
export const createOptionalEmailRules = (): FormItemRule[] => [
  {
    validator: (_rule, value, callback) => {
      const email = String(value ?? '').trim();
      if (!email) {
        callback();
        return;
      }
      if (CHINESE_CHAR_PATTERN.test(email)) {
        callback(new Error('电子邮箱不允许输入汉字'));
        return;
      }
      if (!EMAIL_FORMAT_PATTERN.test(email)) {
        callback(new Error('请输入正确的邮箱'));
        return;
      }
      callback();
    },
    trigger: ['blur', 'change']
  }
];
