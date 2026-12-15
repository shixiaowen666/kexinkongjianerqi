package org.dromara.trustspace.space.service;

import org.dromara.trustspace.space.domain.bo.TsPortalConfigBo;
import org.dromara.trustspace.space.domain.vo.TsPortalConfigVo;

/**
 * 子空间门户配置服务（P04）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsPortalConfigService {

    /** 配置 + Banner + 推荐伙伴一体返回；无配置时以模板默认值初始化（不落库） */
    TsPortalConfigVo get(Long spaceId);

    /** 保存（配置 + Banner 全量替换 + 推荐全量替换）；空间停用时拒绝 */
    void save(Long spaceId, TsPortalConfigBo bo);

    /** 发布：刷新 publish_time（保存即生效，发布仅作为版本标记） */
    void publish(Long spaceId);
}
