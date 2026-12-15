/*
 * 标题：      adaptAnalysisLineChart.ts
 * 功能：      数据分析折线 LineVO → categories + series
 * 说明：      跨月会出现重复 X 轴标签（如首尾皆「15日」），必须按索引对齐，禁止用 label 做 Map key
 * 当前版本：   1.0
 * 开发信息：   Created by 郭旭东 2026-09-15
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      初版：索引优先对齐；兼容 xAxisData/xaxisData、axisYValue/yvalue
 */

/** 折线点（兼容接口大小写/别名字段） */
export interface AnalysisLinePointLike {
  axisXLabel?: string;
  axisYValue?: number;
  xaxis?: string;
  yvalue?: number;
}

/** 折线系列 */
export interface AnalysisLineSeriesLike {
  seriesName?: string;
  data?: AnalysisLinePointLike[];
}

/** 折线 VO */
export interface AnalysisLineChartLike {
  title?: string;
  xAxisData?: string[];
  /** 部分接口返回小写 xaxisData */
  xaxisData?: string[];
  seriesList?: AnalysisLineSeriesLike[];
}

/** 图表组件使用的多系列折线结构 */
export interface AnalysisAxisChartVO {
  categories: string[];
  series: Array<{ name: string; data: number[] }>;
}

/** 读取点的 Y 值 */
const readPointY = (point?: AnalysisLinePointLike | null): number => {
  const y = Number(point?.axisYValue ?? point?.yvalue);
  return Number.isFinite(y) ? y : 0;
};

/** 读取点的 X 标签 */
const readPointX = (point?: AnalysisLinePointLike | null): string => {
  return String(point?.axisXLabel ?? point?.xaxis ?? '');
};

/**
 * 将后端 LineVO 转为图表 categories + series
 * @param line 接口折线数据
 */
export const adaptAnalysisLineChart = (line?: AnalysisLineChartLike | null): AnalysisAxisChartVO => {
  if (!line) {
    return { categories: [], series: [] };
  }

  const seriesList = Array.isArray(line.seriesList) ? line.seriesList : [];
  const axisData =
    Array.isArray(line.xAxisData) && line.xAxisData.length
      ? line.xAxisData
      : Array.isArray(line.xaxisData) && line.xaxisData.length
        ? line.xaxisData
        : null;

  const categories = axisData
    ? axisData.map(String)
    : (seriesList[0]?.data || []).map((point) => readPointX(point));

  const series = seriesList.map((item) => {
    const points = Array.isArray(item.data) ? item.data : [];
    // 仅作长度不一致时的补洞；同 label 只记首次，避免跨月重复标签互相覆盖
    const firstLabelMap = new Map<string, number>();
    points.forEach((point) => {
      const key = readPointX(point).trim();
      if (key && !firstLabelMap.has(key)) {
        firstLabelMap.set(key, readPointY(point));
      }
    });

    return {
      name: item.seriesName || '-',
      // 优先按索引对齐（正确处理首尾同为「15日」）；缺位再按 label 首次出现回退
      data: categories.map((category, index) => {
        const point = points[index];
        if (point) {
          return readPointY(point);
        }
        const key = String(category ?? '').trim();
        if (firstLabelMap.has(key)) {
          return firstLabelMap.get(key) as number;
        }
        return 0;
      })
    };
  });

  return { categories, series };
};
