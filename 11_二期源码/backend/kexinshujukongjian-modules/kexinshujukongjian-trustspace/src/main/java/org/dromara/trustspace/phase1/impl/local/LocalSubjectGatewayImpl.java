package org.dromara.trustspace.phase1.impl.local;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.phase1.domain.TsP1Subject;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1SubjectDTO;
import org.dromara.trustspace.phase1.gateway.Phase1SubjectGateway;
import org.dromara.trustspace.phase1.mapper.TsP1SubjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 一期主体适配 · 本地实现
 * <p>
 * 用户 → 主体 的映射：本地实现通过 ts_partner.account_user_id 反查（伙伴账号登录即其主体）。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.phase1", name = "mode", havingValue = "local", matchIfMissing = true)
public class LocalSubjectGatewayImpl implements Phase1SubjectGateway {

    private final TsP1SubjectMapper subjectMapper;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public P1Page<P1SubjectDTO> page(P1PageQuery q) {
        LambdaQueryWrapper<TsP1Subject> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(q.getKeyword())) {
            lqw.and(w -> w.like(TsP1Subject::getSubjectName, q.getKeyword()).or().likeRight(TsP1Subject::getCreditCode, q.getKeyword()));
        }
        lqw.in(q.getTypes() != null && !q.getTypes().isEmpty(), TsP1Subject::getSubjectType, q.getTypes());
        lqw.in(q.getIds() != null && !q.getIds().isEmpty(), TsP1Subject::getSubjectId, q.getIds());
        lqw.orderByDesc(TsP1Subject::getUpdateTime);
        Page<TsP1Subject> page = subjectMapper.selectPage(new Page<>(q.getPageNum(), q.getPageSize()), lqw);
        return P1Page.of(page.getRecords().stream().map(s -> MapstructUtils.convert(s, P1SubjectDTO.class)).collect(Collectors.toList()), page.getTotal());
    }

    @Override
    public P1SubjectDTO getById(Long subjectId) {
        TsP1Subject s = subjectMapper.selectById(subjectId);
        return s == null ? null : MapstructUtils.convert(s, P1SubjectDTO.class);
    }

    @Override
    public P1SubjectDTO getByCreditCode(String creditCode) {
        TsP1Subject s = subjectMapper.selectOne(Wrappers.<TsP1Subject>lambdaQuery().eq(TsP1Subject::getCreditCode, creditCode).last("limit 1"));
        return s == null ? null : MapstructUtils.convert(s, P1SubjectDTO.class);
    }

    @Override
    public Map<Long, P1SubjectDTO> mapByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        return subjectMapper.selectByIds(ids).stream().map(s -> MapstructUtils.convert(s, P1SubjectDTO.class))
            .collect(Collectors.toMap(P1SubjectDTO::getSubjectId, Function.identity(), (a, b) -> a));
    }

    @Override
    public Long currentUserSubjectId(Long userId) {
        if (userId == null) {
            return null;
        }
        List<Long> ids = jdbcTemplate.queryForList(
            "select subject_id from ts_partner where account_user_id = ? and del_flag = '0' and subject_id is not null limit 1", Long.class, userId);
        return ids.isEmpty() ? null : ids.get(0);
    }
}
