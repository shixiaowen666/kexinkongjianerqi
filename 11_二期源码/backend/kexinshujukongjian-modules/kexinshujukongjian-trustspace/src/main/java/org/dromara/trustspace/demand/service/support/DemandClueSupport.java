package org.dromara.trustspace.demand.service.support;

import com.baomidou.mybatisplus.core.toolkit.IdWorker;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.BizNoService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.*;

/**
 * 需求转线索 · ts_clue 直插支撑
 * <p>
 * 说明：ts_clue 实体与 Service 由 W5 实现；为避免实体同名冲突，W4 先以 JdbcTemplate 直插（字段与 03_schema_biz.sql ts_clue 一致），
 * W5 合入 main 后可切换为调用其 Service（PR 中说明）。
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class DemandClueSupport {

    private final JdbcTemplate jdbcTemplate;
    private final BizNoService bizNoService;

    /** 线索入参（最小字段集） */
    public record ClueDraft(String clueName, String customerName, String clueSource, Long referrerPartnerId, String referrerPartnerName,
                            String industryCode, String contactName, String contactTitle, String contactPhone, String intention,
                            BigDecimal budget, LocalDate expectedDealDate, Long ownerUserId, String ownerName, Long ownerDeptId,
                            String clueLevel, Long demandId, Long operatorId, Long operatorDeptId) {
    }

    /** 插入线索，返回 (clueId, clueNo) */
    public Map.Entry<Long, String> insert(ClueDraft c) {
        long clueId = IdWorker.getId();
        String clueNo = bizNoService.nextDaily(TsConstants.SeqKey.CLUE);
        Timestamp now = new Timestamp(System.currentTimeMillis());
        String sql = "insert into ts_clue (clue_id, clue_no, clue_name, customer_name, clue_source, referrer_partner_id, referrer_partner_name, "
            + "industry_code, contact_name, contact_title, contact_phone, intention, budget, expected_deal_date, owner_user_id, owner_name, owner_dept_id, "
            + "clue_level, clue_status, follow_count, last_follow_time, next_follow_time, demand_id, opportunity_id, invalid_reason, del_flag, "
            + "create_dept, create_by, create_time, update_by, update_time) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
        jdbcTemplate.update(sql, clueId, clueNo, c.clueName(), c.customerName(), c.clueSource(), c.referrerPartnerId(), c.referrerPartnerName(),
            c.industryCode(), c.contactName(), c.contactTitle(), c.contactPhone(), c.intention(), c.budget(),
            c.expectedDealDate() == null ? null : Date.valueOf(c.expectedDealDate()), c.ownerUserId(), c.ownerName(), c.ownerDeptId(),
            StringUtils.isBlank(c.clueLevel()) ? "C" : c.clueLevel(), "PENDING", 0, null, null, c.demandId(), null, null, "0",
            c.operatorDeptId(), c.operatorId(), now, c.operatorId(), now);
        return new AbstractMap.SimpleEntry<>(clueId, clueNo);
    }

    /** 批量取线索编号（列表「已转线索」列） */
    public Map<Long, String> clueNoByIds(Collection<Long> clueIds) {
        if (clueIds == null || clueIds.isEmpty()) {
            return Collections.emptyMap();
        }
        String in = String.join(",", Collections.nCopies(clueIds.size(), "?"));
        Map<Long, String> map = new HashMap<>();
        jdbcTemplate.query("select clue_id, clue_no from ts_clue where del_flag = '0' and clue_id in (" + in + ")", rs -> {
            map.put(rs.getLong(1), rs.getString(2));
        }, clueIds.toArray());
        return map;
    }
}
