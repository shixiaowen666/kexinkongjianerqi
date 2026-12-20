/**
 * 标题：      api/trustspace/reslib/phase1.ts
 * 功能：      一期对象透传 DTO（仅字段清单；资源/产品主体已映射为 Card/Detail Vo）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
export interface P1ResourceFieldDTO {
  fieldId: number | string;
  fieldName: string;
  fieldType: string;
  sensitive?: boolean;
  fieldDesc?: string;
  sortNo?: number;
}
