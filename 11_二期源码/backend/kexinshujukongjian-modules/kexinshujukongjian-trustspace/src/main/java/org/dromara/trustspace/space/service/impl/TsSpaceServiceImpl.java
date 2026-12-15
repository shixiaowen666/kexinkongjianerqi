package org.dromara.trustspace.space.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.enums.SpaceStatusEnum;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.domain.TsSpaceMember;
import org.dromara.trustspace.space.domain.bo.TsSpaceQueryBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceVo;
import org.dromara.trustspace.space.mapper.TsSpaceMapper;
import org.dromara.trustspace.space.mapper.TsSpaceMemberMapper;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 子空间服务实现
 * <p>
 * 数据权限：超管 / 管理员 / 操作员 看全部；其他角色只看本人创建、本人负责或本人为成员的空间。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsSpaceServiceImpl implements ITsSpaceService {

    /** 可看全部空间的角色 */
    private static final Set<String> ALL_SCOPE_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "spaceName", "space_name", "status", "status", "createTime", "create_time");

    private final TsSpaceMapper spaceMapper;
    private final TsSpaceMemberMapper memberMapper;
    private final UserService userService;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public TableDataInfo<TsSpaceVo> page(TsSpaceQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsSpace> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        Page<TsSpaceVo> page = spaceMapper.selectVoPage(pageQuery.build(), lqw);
        page.getRecords().forEach(this::enrich);
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsSpaceVo> listForExport(TsSpaceQueryBo bo) {
        LambdaQueryWrapper<TsSpace> lqw = buildWrapper(bo).orderByDesc(TsSpace::getCreateTime);
        List<TsSpaceVo> list = spaceMapper.selectVoList(lqw);
        list.forEach(this::enrich);
        return list;
    }

    @Override
    public TsSpaceVo getById(Long spaceId) {
        TsSpaceVo vo = spaceMapper.selectVoById(spaceId);
        if (vo == null) {
            throw new ServiceException("子空间不存在");
        }
        return enrich(vo);
    }

    @Override
    public TsSpace getEntity(Long spaceId) {
        return spaceMapper.selectById(spaceId);
    }

    @Override
    public TsSpaceVo getByCode(String spaceCode) {
        TsSpaceVo vo = spaceMapper.selectVoOne(Wrappers.<TsSpace>lambdaQuery().eq(TsSpace::getSpaceCode, StringUtils.upperCase(spaceCode)));
        return vo == null ? null : enrich(vo);
    }

    @Override
    public List<TsSpaceVo> listMine() {
        LambdaQueryWrapper<TsSpace> lqw = Wrappers.<TsSpace>lambdaQuery().ne(TsSpace::getStatus, SpaceStatusEnum.DRAFT.getCode());
        applyScope(lqw);
        lqw.orderByAsc(TsSpace::getSortNo).orderByDesc(TsSpace::getCreateTime);
        List<TsSpaceVo> list = spaceMapper.selectVoList(lqw);
        list.forEach(this::enrich);
        return list;
    }

    @Override
    public List<TsSpaceVo> listEffective() {
        List<TsSpaceVo> list = spaceMapper.selectVoList(Wrappers.<TsSpace>lambdaQuery()
            .eq(TsSpace::getStatus, SpaceStatusEnum.EFFECTIVE.getCode()).orderByAsc(TsSpace::getSortNo));
        list.forEach(this::enrich);
        return list;
    }

    @Override
    public boolean existsName(String spaceName, Long excludeSpaceId) {
        return spaceMapper.exists(Wrappers.<TsSpace>lambdaQuery().eq(TsSpace::getSpaceName, spaceName)
            .ne(excludeSpaceId != null, TsSpace::getSpaceId, excludeSpaceId));
    }

    @Override
    public boolean existsCode(String spaceCode, Long excludeSpaceId) {
        return spaceMapper.exists(Wrappers.<TsSpace>lambdaQuery().eq(TsSpace::getSpaceCode, spaceCode)
            .ne(excludeSpaceId != null, TsSpace::getSpaceId, excludeSpaceId));
    }

    @Override
    public void toggle(Long spaceId, boolean enable) {
        TsSpace s = spaceMapper.selectById(spaceId);
        if (s == null) {
            throw new ServiceException("子空间不存在");
        }
        if (enable) {
            if (!SpaceStatusEnum.DISABLED.getCode().equals(s.getStatus())) {
                throw new ServiceException("仅已停用的空间可启用");
            }
            s.setStatus(SpaceStatusEnum.EFFECTIVE.getCode());
            s.setDisableTime(null);
        } else {
            if (!SpaceStatusEnum.EFFECTIVE.getCode().equals(s.getStatus())) {
                throw new ServiceException("仅已生效的空间可停用");
            }
            s.setStatus(SpaceStatusEnum.DISABLED.getCode());
            s.setDisableTime(new Date());
        }
        spaceMapper.updateById(s);
    }

    @Override
    public void checkAccess(Long spaceId) {
        if (spaceId == null) {
            throw new ServiceException("请先选择空间");
        }
        if (isAllScope()) {
            return;
        }
        Long userId = LoginHelper.getUserId();
        boolean ok = spaceMapper.exists(Wrappers.<TsSpace>lambdaQuery().eq(TsSpace::getSpaceId, spaceId)
            .and(w -> w.eq(TsSpace::getOwnerUserId, userId).or().eq(TsSpace::getCreateBy, userId)))
            || memberMapper.exists(Wrappers.<TsSpaceMember>lambdaQuery().eq(TsSpaceMember::getSpaceId, spaceId)
            .eq(TsSpaceMember::getUserId, userId).eq(TsSpaceMember::getStatus, "0"));
        if (!ok) {
            throw new ServiceException("您没有该空间的访问权限");
        }
    }

    @Override
    public void refreshShelfProgress(Long spaceId) {
        Integer cnt = jdbcTemplate.queryForObject("select count(1) from ts_shelf_item where space_id = ? and shelf_status = 'ON'", Integer.class, spaceId);
        TsSpace upd = new TsSpace();
        upd.setSpaceId(spaceId);
        upd.setProgressShelf(cnt != null && cnt > 0 ? "1" : "0");
        spaceMapper.updateById(upd);
    }

    // ------------------------------------------------------------------ private

    private LambdaQueryWrapper<TsSpace> buildWrapper(TsSpaceQueryBo bo) {
        LambdaQueryWrapper<TsSpace> lqw = Wrappers.lambdaQuery();
        if (bo != null) {
            if (StringUtils.isNotBlank(bo.getKeyword())) {
                String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
                lqw.and(w -> w.likeRight(TsSpace::getSpaceName, kw).or().likeRight(TsSpace::getSpaceCode, kw.toUpperCase()));
            }
            lqw.in(bo.getIndustryCodes() != null && !bo.getIndustryCodes().isEmpty(), TsSpace::getIndustryCode, bo.getIndustryCodes());
            lqw.in(bo.getStatusList() != null && !bo.getStatusList().isEmpty(), TsSpace::getStatus, bo.getStatusList());
            lqw.eq(StringUtils.isNotBlank(bo.getApproveStatus()), TsSpace::getApproveStatus, bo.getApproveStatus());
            lqw.ge(bo.getCreateTimeFrom() != null, TsSpace::getCreateTime, bo.getCreateTimeFrom());
            lqw.le(bo.getCreateTimeTo() != null, TsSpace::getCreateTime, bo.getCreateTimeTo());
            if (Boolean.TRUE.equals(bo.getMineOnly())) {
                Long uid = LoginHelper.getUserId();
                lqw.and(w -> w.eq(TsSpace::getOwnerUserId, uid).or().eq(TsSpace::getCreateBy, uid));
            }
        }
        applyScope(lqw);
        return lqw;
    }

    /** 非管理员只看本人创建 / 负责 / 成员的空间 */
    private void applyScope(LambdaQueryWrapper<TsSpace> lqw) {
        if (isAllScope()) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        List<Long> memberSpaceIds = memberMapper.selectList(Wrappers.<TsSpaceMember>lambdaQuery()
                .select(TsSpaceMember::getSpaceId).eq(TsSpaceMember::getUserId, uid).eq(TsSpaceMember::getStatus, "0"))
            .stream().map(TsSpaceMember::getSpaceId).collect(Collectors.toList());
        lqw.and(w -> {
            w.eq(TsSpace::getOwnerUserId, uid).or().eq(TsSpace::getCreateBy, uid);
            if (!memberSpaceIds.isEmpty()) {
                w.or().in(TsSpace::getSpaceId, memberSpaceIds);
            }
        });
    }

    private boolean isAllScope() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(ALL_SCOPE_ROLES::contains);
    }

    private void applyOrder(LambdaQueryWrapper<TsSpace> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.containsKey(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "spaceName" -> lqw.orderBy(true, asc, TsSpace::getSpaceName);
                case "status" -> lqw.orderBy(true, asc, TsSpace::getStatus);
                default -> lqw.orderBy(true, asc, TsSpace::getCreateTime);
            }
            // 已在 wrapper 中排序，清空 PageQuery 排序避免重复
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.orderByDesc(TsSpace::getCreateTime);
        }
    }

    private TsSpaceVo enrich(TsSpaceVo vo) {
        vo.setIndustryName(IndustryEnum.labelOf(vo.getIndustryCode()));
        vo.setOwnerPhone(MaskUtils.phone(vo.getOwnerPhone()));
        int p = 0;
        if ("1".equals(vo.getProgressPortal())) p++;
        if ("1".equals(vo.getProgressCenter())) p++;
        if ("1".equals(vo.getProgressShelf())) p++;
        vo.setProgressCount(p);
        if (vo.getCreateBy() != null) {
            vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
        }
        return vo;
    }
}
