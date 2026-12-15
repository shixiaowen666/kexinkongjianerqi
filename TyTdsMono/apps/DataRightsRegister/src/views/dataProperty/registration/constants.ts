/**
 * 标题：      registration/constants.ts
 * 功能：      数据产权登记表单常量
 * 说明：      长提示文案等，供首次登记 / 变更等弹窗复用
 * 当前版本：  1.1
 * 创建信息：  Created by 杨一良 on 2026-09-13
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-09-13：补充数据形态完整提示文案，避免输入框截断后无法查看
 *   -  2026-10-10：补充数据量提示与数值、单位拼接
 *   -  2026-10-13：数据名称长提示同样用悬停展示
 */

/** 数据名称输入框完整提示（过长时配合 tooltip 悬停展示） */
export const DATA_NAME_PLACEHOLDER = '请输入数据名称（建议包含时间、地域、行业、内容、数据类型）';

/** 数据形态输入框完整提示（过长时配合 tooltip 悬停展示） */
export const DATA_FORMAT_PLACEHOLDER =
  '请输入数据形态（包含但不限于数据库、文档、文本、图像、视频、音频、图纸、表格等）';

/** 数据量输入框提示 */
export const DATA_VOLUME_PLACEHOLDER = '请输入数据的规模和量级（xx条数据、xxTB）';

/**
 * 拼接数据量与单位，如 100条、100TB
 * 单位为空时只展示数值
 */
export const formatDataVolume = (volume?: number | string | null, unitLabel?: string) => {
  if (volume == null || volume === '') return '无';
  const unit = unitLabel && unitLabel !== '无' ? unitLabel : '';
  return unit ? `${volume}${unit}` : String(volume);
};
