/**
 * 标题：         scenes.ts
 * 功能：         首页「特色场景」7 张卡片静态数据（七大行业场景）
 * 说明：         文案依据原型页（index-v5）与《场景搭建》清单；封面为按 7 个行业场景生成的专属配图（16:9 JPG，见 images/home/scenes）；
 *              每卡含行业标签、谁在用、痛点、怎么用、产出；暂无对应接口
 * 当前版本：     1.3
 * 创建人：       沈鑫
 * 创建信息：     Created by 沈鑫 on 2026-12-03
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：创建：首页深紫改版特色场景数据
 *   -  2026-12-07：场景数据与原型页（index-v5）对齐：由 3 类重复卡片改为七大行业 7 个场景，补充行业标签与完整文案；为 7 个场景各生成一张专属配图并替换原 3 张循环封面；场景 who/pain/how/output 文案按原型页（index-v5.1）精简为四行短文案
 */
import financeCover from '@/assets/images/home/scenes/scene-finance.jpg';
import energyCover from '@/assets/images/home/scenes/scene-energy.jpg';
import geoCover from '@/assets/images/home/scenes/scene-geo.jpg';
import logisticsCover from '@/assets/images/home/scenes/scene-logistics.jpg';
import cultureCover from '@/assets/images/home/scenes/scene-culture.jpg';
import meteorologyCover from '@/assets/images/home/scenes/scene-meteorology.jpg';
import healthcareCover from '@/assets/images/home/scenes/scene-healthcare.jpg';

/** 封面图：与 SCENES 七个行业场景按顺序一一对应 */
const COVERS = [financeCover, energyCover, geoCover, logisticsCover, cultureCover, meteorologyCover, healthcareCover];

export interface PortalScene {
  title: string;
  /** 行业标签（原型页 .scene-kind） */
  kind: string;
  cover: string;
  who: string;
  pain: string;
  how: string;
  output: string;
}

/** 场景文案（不含封面），按原型顺序排列 */
const RAW: Omit<PortalScene, 'cover'>[] = [
  {
    title: '数据资产质押融资',
    kind: '金融服务',
    who: '持有数据资产的中小企业、合作银行与第三方评估机构',
    pain: '数据资产权属不清、估值缺乏依据，企业有“数”难贷，银行不敢押',
    how: '在线办理数据资产登记并上链存证 → 空间内完成价值核验 → 对接动产融资登记系统办理质押备案 → 银行放款后动态核查质押状态',
    output: '数据资产质押贷款；“确权—评估—质押—放款—处置”全流程日志可查'
  },
  {
    title: '能碳管理平台',
    kind: '工业能源',
    who: '政府节能主管部门、公共机构与重点用能企业',
    pain: '能耗数据靠企业自报、真实性无法核验，节能改造“节能量算不清”频繁扯皮',
    how: '电、水、气、热等能耗数据源头采集并区块链存证 → 按行业标准核算碳排放 → 输出能耗对标、节能诊断与“基准—节能量”双核证数据',
    output: '政府考核可信底账、节能项目链上结算依据、绿色金融风控数据'
  },
  {
    title: '农险精准定损平台',
    kind: '地理时空',
    who: '保险机构、农业经营主体',
    pain: '人工查勘定损慢、成本高，受灾面积与损失程度难以精准核定',
    how: '融合多源卫星遥感与无人机低空探测数据 → 圈定投保地块、核实作物类型与种植面积 → 时序影像比对锁定损失范围，关键数据上链存证',
    output: '承保验标与精准定损结果，定损准确率优于传统人工模式'
  },
  {
    title: '运输路线精准优化服务',
    kind: '交通物流',
    who: '物流企业、绿通企业与交通主管部门',
    pain: '运输路线选择盲目，拥堵延误导致燃油浪费与履约超时',
    how: '基于高速公路出入口车型车流量数据集 → 分析分日期、分出入口、分车型的通行特征 → 匹配运力投放时段与最优运输路线',
    output: '最优路线方案，降低燃油与调度成本，提升运输履约效率'
  },
  {
    title: '数字门票',
    kind: '文化旅游',
    who: '景区、文博场馆与会展赛事运营方',
    pain: '假票黄牛难杜绝、票务数据孤岛，二次消费拉动不足',
    how: '发行数字藏品门票 → 线下核销生成链上数字票根 → 票根解锁折扣、专属服务等权益 → 结合隐私计算开展客群画像与客流预测',
    output: '票务全程可溯源、不可篡改，复购率与精细化运营水平提升'
  },
  {
    title: '气象赋能农险',
    kind: '气象服务',
    who: '保险机构、农业经营主体与气象部门',
    pain: '农险费率定价粗放，灾后定损慢、赔付不及时',
    how: '打通气象、农业、保险多方数据 → 融合长时序气象灾害记录与地块种植、作物数据 → 保前精准定价、灾前预警干预、灾后精准定损',
    output: '公平费率方案与快速赔付，配套防灾气象指导降低减产损失'
  },
  {
    title: '三医联动',
    kind: '医疗健康',
    who: '医保部门、保险机构与医药企业',
    pain: '医疗数据敏感，跨机构不敢共享，核保风控缺乏真实数据支撑',
    how: '依托隐私计算与区块链，原始数据不出库 → 可信空间内授权使用医保结算与就诊行为脱敏数据集 → 联合保险机构构建核保医疗评分模型',
    output: '智能化核保风控支持，医疗公共数据合规流通的可复制范式'
  }
];

/** 补齐封面：与七个行业场景一一对应 */
export const SCENES: PortalScene[] = RAW.map((v, i) => ({
  ...v,
  cover: COVERS[i]
}));
