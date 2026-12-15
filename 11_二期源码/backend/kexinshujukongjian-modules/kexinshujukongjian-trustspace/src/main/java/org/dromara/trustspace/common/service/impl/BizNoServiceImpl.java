package org.dromara.trustspace.common.service.impl;

import lombok.RequiredArgsConstructor;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.mapper.TsSeqMapper;
import org.dromara.trustspace.common.service.BizNoService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/**
 * 业务编号生成实现（独立事务 REQUIRES_NEW，避免被外层回滚导致序号倒退；序号允许跳号）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class BizNoServiceImpl implements BizNoService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final TsSeqMapper seqMapper;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public String nextDaily(String prefix) {
        String day = LocalDate.now().format(DAY);
        seqMapper.upsertIncrement(prefix, day);
        Long v = seqMapper.selectValue(prefix, day);
        return prefix + day + String.format("%06d", v);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public String nextPartnerNo(String industryCode) {
        String key = TsConstants.SeqKey.PARTNER + "-" + industryCode;
        seqMapper.upsertIncrement(key, "ALL");
        Long v = seqMapper.selectValue(key, "ALL");
        return TsConstants.SeqKey.PARTNER + "-" + industryCode + "-" + String.format("%05d", v);
    }
}
