package org.dromara.trustspace.capability.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.UserDTO;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.DeptService;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.capability.domain.TsCapability;
import org.dromara.trustspace.capability.domain.TsCapabilityProvider;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityBo;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityQueryBo;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityVo;
import org.dromara.trustspace.capability.mapper.TsCapabilityMapper;
import org.dromara.trustspace.capability.mapper.TsCapabilityProviderMapper;
import org.dromara.trustspace.capability.service.ITsCapabilityService;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.partner.domain.TsPartner;
import org.dromara.trustspace.partner.mapper.TsPartnerMapper;
import org.dromara.trustspace.partner.service.support.PartnerSupport;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 生态能力目录实现（内部能力 / 伙伴能力登记，NL 编号，启停）
 * <p>
 * 数据权限：登录即可读（W4 等模块跨端复用）；写操作需 ts:ecoCapability:add/edit/toggle。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsCapabilityServiceImpl implements ITsCapabilityService {

    private static final Set<String> SOURCES = Set.of("INTERNAL", "PARTNER");
    private static final Set<String> TYPES = Set.of("REGISTER", "EVALUATE", "MATCH", "SOLUTION", "TECH", "CONSULT", "TRAIN");
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "capabilityName", "capabilityName", "capabilityType", "capabilityType", "capSource", "capSource", "status", "status",
        "updateTime", "updateTime", "createTime", "createTime");

    private final TsCapabilityMapper capabilityMapper;
    private final TsCapabilityProviderMapper providerMapper;
    private final TsPartnerMapper partnerMapper;
    private final PartnerSupport support;
    private final BizNoService bizNoService;
    private final UserService userService;
    private final DeptService deptService;

    @Override
    public TableDataInfo<TsCapabilityVo> page(TsCapabilityQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsCapability> lqw = Wrappers.lambdaQuery();
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        if (spaceId != null && spaceId > 0) {
            // 本空间 + 平台级（space_id 为空）能力
            lqw.and(w -> w.eq(TsCapability::getSpaceId, spaceId).or().isNull(TsCapability::getSpaceId));
        }
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsCapability::getCapabilityName, kw).or().likeRight(TsCapability::getCapabilityNo, kw.toUpperCase())
                .or().like(TsCapability::getServiceContent, kw).or().like(TsCapability::getProviderNames, kw));
        }
        lqw.eq(StringUtils.isNotBlank(bo.getCapSource()), TsCapability::getCapSource, bo.getCapSource());
        lqw.in(bo.getCapabilityTypes() != null && !bo.getCapabilityTypes().isEmpty(), TsCapability::getCapabilityType, bo.getCapabilityTypes());
        lqw.like(StringUtils.isNotBlank(bo.getSceneTag()), TsCapability::getSceneTags, bo.getSceneTag());
        lqw.eq(bo.getPartnerId() != null, TsCapability::getPartnerId, bo.getPartnerId());
        lqw.eq(StringUtils.isNotBlank(bo.getStatus()), TsCapability::getStatus, bo.getStatus());
        applyOrder(lqw, pageQuery);
        Page<TsCapabilityVo> page = capabilityMapper.selectVoPage(pageQuery.build(), lqw);
        enrich(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TsCapabilityVo getById(Long capabilityId) {
        TsCapabilityVo vo = capabilityMapper.selectVoById(capabilityId);
        if (vo == null) {
            throw new ServiceException("能力不存在");
        }
        enrich(List.of(vo));
        vo.setProviders(providerMapper.selectVoList(Wrappers.<TsCapabilityProvider>lambdaQuery()
            .eq(TsCapabilityProvider::getCapabilityId, capabilityId).orderByAsc(TsCapabilityProvider::getSortNo)));
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsCapabilityBo bo) {
        validate(bo);
        TsCapability e = MapstructUtils.convert(bo, TsCapability.class);
        e.setCapabilityId(null);
        e.setCapabilityNo(bizNoService.nextDaily(TsConstants.SeqKey.CAPABILITY));
        e.setSpaceId(SpaceContext.of(bo.getSpaceId()));
        e.setStatus(TsConstants.NO);
        fillPartnerOrProviders(e, bo);
        capabilityMapper.insert(e);
        saveProviders(e.getCapabilityId(), bo.getProviderUserIds());
        return e.getCapabilityId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsCapabilityBo bo) {
        TsCapability old = require(bo.getCapabilityId());
        validate(bo);
        TsCapability e = MapstructUtils.convert(bo, TsCapability.class);
        e.setCapabilityId(old.getCapabilityId());
        e.setSpaceId(old.getSpaceId());
        fillPartnerOrProviders(e, bo);
        capabilityMapper.updateById(e);
        if (bo.getProviderUserIds() != null) {
            providerMapper.delete(Wrappers.<TsCapabilityProvider>lambdaQuery().eq(TsCapabilityProvider::getCapabilityId, e.getCapabilityId()));
            saveProviders(e.getCapabilityId(), bo.getProviderUserIds());
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void toggle(Long capabilityId, boolean enable) {
        TsCapability e = require(capabilityId);
        String target = enable ? TsConstants.NO : TsConstants.YES;
        if (target.equals(e.getStatus())) {
            throw new ServiceException(enable ? "能力已是启用状态" : "能力已是停用状态");
        }
        TsCapability upd = new TsCapability();
        upd.setCapabilityId(capabilityId);
        upd.setStatus(target);
        capabilityMapper.updateById(upd);
    }

    // ------------------------------------------------------------------ private

    private TsCapability require(Long id) {
        TsCapability e = capabilityMapper.selectById(id);
        if (e == null) {
            throw new ServiceException("能力不存在");
        }
        return e;
    }

    private void validate(TsCapabilityBo bo) {
        if (!SOURCES.contains(bo.getCapSource())) {
            throw new ServiceException("能力来源不合法");
        }
        if (!TYPES.contains(bo.getCapabilityType())) {
            throw new ServiceException("能力类型不合法");
        }
        if (StringUtils.isNotBlank(bo.getSceneTags()) && bo.getSceneTags().split(",").length > 5) {
            throw new ServiceException("适用场景标签最多 5 个");
        }
        if ("PARTNER".equals(bo.getCapSource()) && bo.getPartnerId() == null) {
            throw new ServiceException("伙伴能力须选择所属伙伴");
        }
        if ("INTERNAL".equals(bo.getCapSource()) && (bo.getProviderUserIds() == null || bo.getProviderUserIds().isEmpty())) {
            throw new ServiceException("内部能力至少指定 1 名提供人");
        }
    }

    private void fillPartnerOrProviders(TsCapability e, TsCapabilityBo bo) {
        if ("PARTNER".equals(bo.getCapSource())) {
            TsPartner p = partnerMapper.selectById(bo.getPartnerId());
            if (p == null) {
                throw new ServiceException("所属伙伴不存在");
            }
            e.setProviderNames(p.getPartnerName());
            e.setProviderDeptId(null);
            e.setProviderDept(null);
            if (StringUtils.isBlank(e.getContactPhone())) {
                e.setContactPhone(p.getContactPhone());
            }
        } else {
            e.setPartnerId(null);
            List<UserDTO> users = userService.selectListByIds(bo.getProviderUserIds());
            if (users.size() != new HashSet<>(bo.getProviderUserIds()).size()) {
                throw new ServiceException("提供人中存在无效账号");
            }
            e.setProviderNames(users.stream().map(UserDTO::getNickName).collect(Collectors.joining(",")));
            e.setProviderDeptId(users.get(0).getDeptId());
            e.setProviderDept(deptName(users.get(0).getDeptId()));
        }
    }

    private void saveProviders(Long capabilityId, List<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return;
        }
        List<UserDTO> users = userService.selectListByIds(userIds);
        Map<Long, UserDTO> map = users.stream().collect(Collectors.toMap(UserDTO::getUserId, u -> u, (a, b) -> a));
        int i = 0;
        for (Long uid : new LinkedHashSet<>(userIds)) {
            UserDTO u = map.get(uid);
            if (u == null) {
                continue;
            }
            TsCapabilityProvider p = new TsCapabilityProvider();
            p.setCapabilityId(capabilityId);
            p.setUserId(uid);
            p.setUserName(u.getNickName());
            p.setDeptId(u.getDeptId());
            p.setDeptName(deptName(u.getDeptId()));
            p.setSortNo(i++);
            providerMapper.insert(p);
        }
    }

    private String deptName(Long deptId) {
        return deptId == null ? null : deptService.selectDeptNameByIds(String.valueOf(deptId));
    }

    private void applyOrder(LambdaQueryWrapper<TsCapability> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.containsKey(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "capabilityName" -> lqw.orderBy(true, asc, TsCapability::getCapabilityName);
                case "capabilityType" -> lqw.orderBy(true, asc, TsCapability::getCapabilityType);
                case "capSource" -> lqw.orderBy(true, asc, TsCapability::getCapSource);
                case "status" -> lqw.orderBy(true, asc, TsCapability::getStatus);
                case "createTime" -> lqw.orderBy(true, asc, TsCapability::getCreateTime);
                default -> lqw.orderBy(true, asc, TsCapability::getUpdateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.orderByAsc(TsCapability::getStatus).orderByDesc(TsCapability::getUpdateTime);
        }
    }

    private void enrich(List<TsCapabilityVo> list) {
        if (list.isEmpty()) {
            return;
        }
        Map<Long, String> spaces = support.spaceNames(list.stream().map(TsCapabilityVo::getSpaceId).collect(Collectors.toList()));
        List<Long> pids = list.stream().map(TsCapabilityVo::getPartnerId).filter(Objects::nonNull).distinct().toList();
        Map<Long, TsPartner> partners = pids.isEmpty() ? Map.of() : partnerMapper.selectList(Wrappers.<TsPartner>lambdaQuery()
                .select(TsPartner::getPartnerId, TsPartner::getPartnerName, TsPartner::getPartnerNo).in(TsPartner::getPartnerId, pids))
            .stream().collect(Collectors.toMap(TsPartner::getPartnerId, p -> p, (a, b) -> a));
        for (TsCapabilityVo vo : list) {
            vo.setSpaceName(vo.getSpaceId() == null ? "平台" : spaces.get(vo.getSpaceId()));
            TsPartner p = vo.getPartnerId() == null ? null : partners.get(vo.getPartnerId());
            if (p != null) {
                vo.setPartnerName(p.getPartnerName());
                vo.setPartnerNo(p.getPartnerNo());
            }
            vo.setContactPhone(MaskUtils.phone(vo.getContactPhone()));
            if (vo.getCreateBy() != null) {
                vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
            }
        }
    }
}
