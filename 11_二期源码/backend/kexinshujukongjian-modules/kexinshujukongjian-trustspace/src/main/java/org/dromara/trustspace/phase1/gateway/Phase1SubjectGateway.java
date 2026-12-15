package org.dromara.trustspace.phase1.gateway;

import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1SubjectDTO;

import java.util.List;
import java.util.Map;

/**
 * 一期能力适配层 · 主体（数商 / 服务商 / 机构）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface Phase1SubjectGateway {

    P1Page<P1SubjectDTO> page(P1PageQuery query);

    P1SubjectDTO getById(Long subjectId);

    P1SubjectDTO getByCreditCode(String creditCode);

    Map<Long, P1SubjectDTO> mapByIds(List<Long> subjectIds);

    /** 当前登录用户所属主体（卖方 / 服务商 按主体过滤用；无主体返回 null） */
    Long currentUserSubjectId(Long userId);
}
