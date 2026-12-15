/** 后端 int64 主键字段，JSON 解析前转为字符串避免精度丢失 */
const SAFE_ID_FIELDS = [
  'parterId',
  'parterIds',
  'centerId',
  'centerIds',
  'bannerId',
  'bannerIds',
  'websiteId'
] as const;

const SINGLE_ID_PATTERN = new RegExp(
  `"(${SAFE_ID_FIELDS.filter((field) => !field.endsWith('Ids')).join('|')})"\\s*:\\s*(\\d{15,})`,
  'g'
);

const ARRAY_ID_PATTERN = new RegExp(
  `"(${SAFE_ID_FIELDS.filter((field) => field.endsWith('Ids')).join('|')})"\\s*:\\s*\\[([\\d,\\s]+)\\]`,
  'g'
);

/** 将响应 JSON 中的大整数 ID 转为字符串后再 parse */
export const parseJsonWithSafeIds = (data: string) => {
  const normalized = data
    .replace(SINGLE_ID_PATTERN, '"$1":"$2"')
    .replace(ARRAY_ID_PATTERN, (_match, key: string, values: string) => {
      const safeValues = values.replace(/(\d{15,})/g, '"$1"');
      return `"${key}":[${safeValues}]`;
    });

  return JSON.parse(normalized);
};

/** 统一将 ID 转为字符串，避免 number 精度问题 */
export const toSafeId = (id: string | number | null | undefined) => {
  if (id == null || id === '') return '';
  return String(id);
};
