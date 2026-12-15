package org.dromara.trustspace.common.service;

/**
 * 业务编号生成服务
 * <p>
 * 规则：
 * <ul>
 *   <li>日期型：前缀 + yyyyMMdd + 6 位当日序号，如 SH20261211000001（空间申请 KJ / 资源上架 SH / 产品上架 CP / 需求 XQ / 线索 XS / 商机 SJ / 项目 XM / 任务 RW / 报告 BG …）</li>
 *   <li>伙伴编号：HB-{行业码}-{5 位序号}，按行业维度累计，如 HB-FIN-00001</li>
 * </ul>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface BizNoService {

    /**
     * 生成日期型业务编号
     *
     * @param prefix 前缀，见 {@link org.dromara.trustspace.common.constant.TsConstants.SeqKey}
     * @return 编号
     */
    String nextDaily(String prefix);

    /**
     * 生成伙伴编号 HB-{行业码}-{5 位}
     *
     * @param industryCode 行业编码
     * @return 编号
     */
    String nextPartnerNo(String industryCode);
}
