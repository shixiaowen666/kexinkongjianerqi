package org.dromara.trustspace.space.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.portal.domain.TsPortalConsult;
import org.dromara.trustspace.portal.mapper.TsPortalConsultMapper;
import org.dromara.trustspace.space.domain.bo.TsSpaceConsultQueryBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceConsultVo;
import org.dromara.trustspace.space.service.ITsSpaceConsultService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.List;
import java.util.Set;

/**
 * 运营中心「咨询 / 订购意向」实现（台账 W2-R4-6）
 * <p>
 * 契约：ts_portal_consult 为 W2 表、列语义冻结；本类只读 + 仅更新 reply_content / reply_time / status 三列（LambdaUpdateWrapper 显式 set）。
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@RequiredArgsConstructor
@Service
public class TsSpaceConsultServiceImpl implements ITsSpaceConsultService {

    private static final String PENDING = "PENDING";
    private static final String REPLIED = "REPLIED";
    private static final Set<String> ORDER_WHITELIST = Set.of("createTime", "replyTime", "status");

    private final TsPortalConsultMapper consultMapper;

    @Override
    public TableDataInfo<TsSpaceConsultVo> page(TsSpaceConsultQueryBo bo, PageQuery pageQuery) {
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        if (spaceId == null) {
            throw new ServiceException("请先选择空间");
        }
        LambdaQueryWrapper<TsPortalConsult> lqw = Wrappers.<TsPortalConsult>lambdaQuery()
            .eq(TsPortalConsult::getSpaceId, spaceId)
            .eq(StringUtils.isNotBlank(bo.getConsultType()), TsPortalConsult::getConsultType, bo.getConsultType())
            .eq(StringUtils.isNotBlank(bo.getStatus()), TsPortalConsult::getStatus, bo.getStatus())
            .eq(StringUtils.isNotBlank(bo.getObjType()), TsPortalConsult::getObjType, bo.getObjType());
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = bo.getKeyword().trim();
            lqw.and(w -> w.like(TsPortalConsult::getObjName, kw).or().like(TsPortalConsult::getContent, kw));
        }
        applyOrder(lqw, pageQuery);
        // W2 Mapper 为原生 BaseMapper（无 selectVoPage）：分页取实体后 Mapstruct 转 Vo
        Page<TsPortalConsult> page = consultMapper.selectPage(new Page<>(pageQuery.getPageNum(), pageQuery.getPageSize()), lqw);
        List<TsSpaceConsultVo> rows = MapstructUtils.convert(page.getRecords(), TsSpaceConsultVo.class);
        rows.forEach(v -> {
            v.setConsultName(MaskUtils.name(v.getConsultName()));
            v.setConsultPhone(MaskUtils.phone(v.getConsultPhone()));
        });
        TableDataInfo<TsSpaceConsultVo> rsp = TableDataInfo.build(rows);
        rsp.setTotal(page.getTotal());
        return rsp;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reply(Long consultId, String replyContent) {
        TsPortalConsult c = consultMapper.selectById(consultId);
        if (c == null) {
            throw new ServiceException("咨询记录不存在");
        }
        Long ctx = SpaceContext.current();
        if (ctx != null && !ctx.equals(c.getSpaceId())) {
            throw new ServiceException("该咨询不属于当前空间");
        }
        if (!PENDING.equals(c.getStatus())) {
            throw new ServiceException("仅待回复的咨询可回复");
        }
        // 仅三列：reply_content / reply_time / status（契约）
        consultMapper.update(null, Wrappers.<TsPortalConsult>lambdaUpdate()
            .eq(TsPortalConsult::getConsultId, consultId)
            .eq(TsPortalConsult::getStatus, PENDING)
            .set(TsPortalConsult::getReplyContent, StringUtils.substring(replyContent.trim(), 0, 1000))
            .set(TsPortalConsult::getReplyTime, new Date())
            .set(TsPortalConsult::getStatus, REPLIED));
    }

    private void applyOrder(LambdaQueryWrapper<TsPortalConsult> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "replyTime" -> lqw.orderBy(true, asc, TsPortalConsult::getReplyTime);
                case "status" -> lqw.orderBy(true, asc, TsPortalConsult::getStatus);
                default -> lqw.orderBy(true, asc, TsPortalConsult::getCreateTime);
            }
            return;
        }
        // 默认：待回复优先、最新在前
        lqw.orderByAsc(TsPortalConsult::getStatus).orderByDesc(TsPortalConsult::getCreateTime);
    }
}
