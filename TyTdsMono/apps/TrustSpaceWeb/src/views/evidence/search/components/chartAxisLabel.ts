/** 根据横轴项目数量计算标签跳过间隔。 */
export const getAxisLabelInterval = (count: number) => {
  if (count <= 7) return 0;
  if (count <= 12) return 1;
  if (count <= 18) return 2;

  return Math.ceil(count / 6) - 1;
};

/** 首尾标签始终保留，其余标签按计算出的间隔均匀显示。 */
export const shouldShowAxisLabel = (index: number, count: number) => {
  const interval = getAxisLabelInterval(count);
  if (interval === 0 || index === 0 || index === count - 1) return true;

  return index % (interval + 1) === 0;
};
