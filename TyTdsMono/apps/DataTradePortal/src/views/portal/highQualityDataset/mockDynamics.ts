/**
 * 标题：      mockDynamics.ts
 * 功能：      高质量数据集页「数据集动态」 mock 数据
 * 说明：      字段与接口原始结构一致，页面直接使用后端字段展示
 * 开发信息：  Created by 郭旭东 on 2026-09-10
 * 修改记录：
 *   - 2026-09-11：移除 VO 映射，列表字段直出
 */

/** 接口列表项 */
export interface DatasetDynamicsRawItem {
  proResourceId: string;
  proResourceName: string;
  proResourceDesc: string;
  companyName: string;
  views: string;
  score: string;
  launchDate: string;
}

/** 接口 mock 原始 list */
export const DATASET_DYNAMICS_RAW_LIST: DatasetDynamicsRawItem[] = [
  {
    proResourceId: '7835b81aaecd47be8e82acb4c9123b63',
    proResourceName: '道路货运安全生产法规标准数据集',
    proResourceDesc:
      '本数据集由山西冀兰科技有限公司整理构建，聚焦道路货运安全生产领域，归集国家及行业现行法律、部门规章、国标、行标，包含《安全生产法》、道路运输行业国标、GA 交通行业标准等权威文本资料。数据集覆盖货运企业安全管理、驾驶员行为、车辆管控、隐患排查、事故处置全业务维度，完成结构化标签拆解，适配货运安全风控系统、合规审核大模型、企业安全台账建设，可直接用于模型训练、合规校验、监管业务开发，助力货运企业落实双重预防机制建设。',
    companyName: '山西冀兰科技有限公司',
    views: '25',
    score: '0',
    launchDate: '2026-08-17 16:49:51'
  },
  {
    proResourceId: '2baf6ce707dd4ef989f5571172c88274',
    proResourceName: '首钢长治钢铁有限公司H型钢轮廓及表面质量自动检测数据集',
    proResourceDesc:
      '产品概述：数据集由首钢长治钢铁有限公司与北京科技大学联合打造，源自国内领先的中型H型钢产线“光学成像-3D轮廓采集-AI缺陷识别”一体化检测系统。数据集涵盖结疤、凹坑、凸起、裂纹等全部典型表面缺陷，同步关联型钢厚度、翼缘宽度等三维轮廓尺寸参数，是国内型钢质检领域稀缺的高质量标准化数据资产。',
    companyName: '首钢长治钢铁有限公司',
    views: '22',
    score: '0',
    launchDate: '2026-07-31 15:34:53'
  },
  {
    proResourceId: 'fbfc94d3b0464abebc37cd8bf464bfbe',
    proResourceName: '钢铁生产能耗优化与碳资产管理数据集',
    proResourceDesc:
      '本数据集是山西晋南钢铁集团响应国家“双碳”战略构建的高质量工业数据资源。覆盖炼铁、炼钢全流程，包含2.5TB结构化表格、时序数据及图像视频，日均新增15GB。核心涵盖高炉燃料比、转炉冶炼周期、碳排放监测等200+项关键指标。该数据集已深度赋能高炉智能优化、连铸精准管控及碳资产精细化管理四大场景，实测实现吨铁降本11.94元、工序等待缩短20%、年减排CO₂ 13.5万吨，是支撑钢铁行业绿色转型与智能化升级的核心数据资产。',
    companyName: '山西晋南钢铁集团有限公司',
    views: '17',
    score: '0',
    launchDate: '2026-07-27 10:24:49'
  },
  {
    proResourceId: 'ae065a3dbbba4df991f09999f67bfad4',
    proResourceName: '山西交控高速公路服务区运行流量数据',
    proResourceDesc:
      '基于山西交控真实、全量的高速公路服务区现场合规采集数据，涵盖服务区各类车流量、驶入率、客流量等核心维度。',
    companyName: '山西交通控股集团有限公司',
    views: '15',
    score: '0',
    launchDate: '2026-07-23 10:46:20'
  },
  {
    proResourceId: '01b3bd22f06f44d9a601dc3055050a4a',
    proResourceName: '山西交控高速公路断面车流量数据',
    proResourceDesc:
      '本数据产品严格遵循行业标准及数据交易合规要求，字段全面覆盖路段标识、时间、门架标识、通行方式、车型细分(客车1-4型、专项作业车1-6型、牵引车3-6型及以上、货车1-6型)五大核心维度',
    companyName: '山西交通控股集团有限公司',
    views: '10',
    score: '0',
    launchDate: '2026-07-23 10:46:18'
  },
  {
    proResourceId: '64bffa99ce9541038baf63e335777d0e',
    proResourceName: '山西交控高速公路出入口车流量数据',
    proResourceDesc:
      '山西交控收费站出入口合规采集数据，涵盖收费站基础信息、日期、出入口、车型、通行方式、通行量等核心字段',
    companyName: '山西交通控股集团有限公司',
    views: '11',
    score: '0',
    launchDate: '2026-07-23 10:46:16'
  },
  {
    proResourceId: '0cc43e052e104637b824d1194b53c253',
    proResourceName: '山西交控高速公路省界门架车流量数据',
    proResourceDesc:
      '山西交控高速公路门架合规采集数据，聚焦门架标识、时间、通行方向、车型、通行方式等维度。',
    companyName: '山西交通控股集团有限公司',
    views: '9',
    score: '0',
    launchDate: '2026-07-23 10:46:13'
  },
  {
    proResourceId: '033ba91e65264c0f850dc5ce64dc6754',
    proResourceName: '政策数据集',
    proResourceDesc:
      '本数据集汇集了中国大陆地区四级行政架构政府、政府部门发布的法规、规章、规范性文件、通知公告、政策解读等结构化数据。每个政策条目包含标题、文号、发文单位、发布日期、效力状态、关键词、摘要、原文链接等字段，支持精确检索、条件过滤、趋势分析',
    companyName: '江苏风云科技服务有限公司',
    views: '17',
    score: '0',
    launchDate: '2026-04-28 16:27:04'
  },
  {
    proResourceId: 'ff5056eca6a64c57862b5f622137f743',
    proResourceName: 'AI产研云山西省综改区区域画像报告',
    proResourceDesc:
      '整合山西转型综改示范区产业、企业、创新、融资等多维数据，生成区域经济运行分析报告，包含产业结构、龙头企业、创新平台及招商引资建议。',
    companyName: '中联恒创（海南）科技集团有限公司',
    views: '20',
    score: '0',
    launchDate: '2026-04-24 10:51:00'
  },
  {
    proResourceId: 'e73812f350b84f6088f4154902918acf',
    proResourceName: 'AI产研云山西省装配式建筑产业链研究报告',
    proResourceDesc:
      '涵盖设计、生产、施工及配套，分析某某企业全产业链布局，提供装配式建筑产业成本效益分析及重点项目跟踪监测。',
    companyName: '中联恒创（海南）科技集团有限公司',
    views: '12',
    score: '0',
    launchDate: '2026-04-24 10:50:56'
  },
  {
    proResourceId: '57012691e0374226a6c3a7b38f2f940e',
    proResourceName: 'AI产研云山西省新能源汽车产业链研究报告',
    proResourceDesc:
      '聚焦山西省新能源汽车产业链，分析整车制造及电池、电机、电控等关键环节，梳理某某企业等链主企业布局，提供产业竞争力评估与发展建议。',
    companyName: '中联恒创（海南）科技集团有限公司',
    views: '8',
    score: '0',
    launchDate: '2026-04-24 10:50:55'
  },
  {
    proResourceId: 'bae776724df84c86aedb27aa103d41d4',
    proResourceName: 'AI产研云山西省新型储能产业链精准招商报告',
    proResourceDesc:
      '基于产业链短板诊断，智能匹配全国优质目标企业，提供企业画像、投资意向分析及触达路径，助力精准招商。',
    companyName: '中联恒创（海南）科技集团有限公司',
    views: '5',
    score: '0',
    launchDate: '2026-04-24 10:50:51'
  }
];
