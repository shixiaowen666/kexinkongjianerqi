package org.dromara.trustspace.partner.service.support;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.system.domain.vo.SysOssVo;
import org.dromara.system.service.ISysOssService;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.partner.domain.TsPartnerQualification;
import org.dromara.trustspace.partner.domain.vo.TsPartnerQualificationVo;
import org.dromara.trustspace.partner.enums.QualStatusEnum;
import org.dromara.trustspace.partner.mapper.TsPartnerQualificationMapper;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.mapper.TsSpaceMapper;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 伙伴域公共支撑：审核员判定 / 行业名 / 空间名批量 / 资质状态计算 / 资质 VO 补齐 OSS
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class PartnerSupport {

    /** 可审核 / 全量数据范围角色 */
    public static final Set<String> AUDITOR_ROLES = Set.of("superadmin", "ts_admin", "ts_operator");
    /** 内部员工角色（客户经理 / 部门负责人） */
    public static final Set<String> STAFF_ROLES = Set.of("ts_account_manager", "ts_dept_leader");
    /** 伙伴侧角色 */
    public static final Set<String> PARTNER_ROLES = Set.of("ts_seller", "ts_service_provider");

    private final TsSpaceMapper spaceMapper;
    private final TsPartnerQualificationMapper qualMapper;
    private final ISysOssService ossService;

    public boolean isAuditor() {
        if (LoginHelper.isSuperAdmin()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(AUDITOR_ROLES::contains);
    }

    public boolean isStaff() {
        if (isAuditor()) {
            return true;
        }
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(STAFF_ROLES::contains);
    }

    public boolean isPartnerSide() {
        Set<String> roles = LoginHelper.getLoginUser().getRolePermission();
        return roles != null && roles.stream().anyMatch(PARTNER_ROLES::contains);
    }

    /** "FIN,CUL" → "金融、文旅" */
    public String industryNames(String codes) {
        if (StringUtils.isBlank(codes)) {
            return null;
        }
        return Arrays.stream(codes.split(",")).map(String::trim).filter(StringUtils::isNotBlank)
            .map(IndustryEnum::labelOf).collect(Collectors.joining("、"));
    }

    public Map<Long, String> spaceNames(Collection<Long> spaceIds) {
        List<Long> ids = spaceIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return spaceMapper.selectList(Wrappers.<TsSpace>lambdaQuery().select(TsSpace::getSpaceId, TsSpace::getSpaceName).in(TsSpace::getSpaceId, ids))
            .stream().collect(Collectors.toMap(TsSpace::getSpaceId, TsSpace::getSpaceName, (a, b) -> a));
    }

    /** 空间编码（小写即门户 slug，如 FIN → /space/fin/...） */
    public Map<Long, String> spaceCodes(Collection<Long> spaceIds) {
        List<Long> ids = spaceIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return spaceMapper.selectList(Wrappers.<TsSpace>lambdaQuery().select(TsSpace::getSpaceId, TsSpace::getSpaceCode).in(TsSpace::getSpaceId, ids))
            .stream().filter(sp -> sp.getSpaceCode() != null).collect(Collectors.toMap(TsSpace::getSpaceId, TsSpace::getSpaceCode, (a, b) -> a));
    }

    /** 资质状态：无到期日 VALID；已过期 EXPIRED；30 天内 EXPIRING */
    public static String qualStatusOf(Date validUntil) {
        if (validUntil == null) {
            return QualStatusEnum.VALID.getCode();
        }
        LocalDate until = validUntil.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
        LocalDate today = LocalDate.now();
        if (until.isBefore(today)) {
            return QualStatusEnum.EXPIRED.getCode();
        }
        if (!until.isAfter(today.plusDays(QualStatusEnum.EXPIRING_DAYS))) {
            return QualStatusEnum.EXPIRING.getCode();
        }
        return QualStatusEnum.VALID.getCode();
    }

    /** 多条资质取最差状态 */
    public static String worst(Collection<String> statuses) {
        if (statuses.contains(QualStatusEnum.EXPIRED.getCode())) {
            return QualStatusEnum.EXPIRED.getCode();
        }
        if (statuses.contains(QualStatusEnum.EXPIRING.getCode())) {
            return QualStatusEnum.EXPIRING.getCode();
        }
        return QualStatusEnum.VALID.getCode();
    }

    /** 资质列表（按 apply 或 partner），补齐文件名 / 地址 */
    public List<TsPartnerQualificationVo> listQuals(Long applyId, Long partnerId) {
        List<TsPartnerQualification> list = qualMapper.selectList(Wrappers.<TsPartnerQualification>lambdaQuery()
            .eq(applyId != null, TsPartnerQualification::getApplyId, applyId)
            .eq(partnerId != null, TsPartnerQualification::getPartnerId, partnerId)
            .orderByAsc(TsPartnerQualification::getQualType).orderByAsc(TsPartnerQualification::getQualId));
        return toVo(list);
    }

    public List<TsPartnerQualificationVo> toVo(List<TsPartnerQualification> list) {
        if (list.isEmpty()) {
            return List.of();
        }
        List<Long> ossIds = list.stream().map(TsPartnerQualification::getOssId).filter(Objects::nonNull).distinct().toList();
        Map<Long, SysOssVo> ossMap = ossIds.isEmpty() ? Map.of()
            : ossService.listByIds(ossIds).stream().collect(Collectors.toMap(SysOssVo::getOssId, Function.identity(), (a, b) -> a));
        return list.stream().map(q -> {
            TsPartnerQualificationVo vo = MapstructUtils.convert(q, TsPartnerQualificationVo.class);
            vo.setStatus(qualStatusOf(q.getValidUntil()));
            SysOssVo oss = q.getOssId() == null ? null : ossMap.get(q.getOssId());
            if (oss != null) {
                vo.setFileName(oss.getOriginalName());
                vo.setUrl(oss.getUrl());
            }
            return vo;
        }).collect(Collectors.toList());
    }
}
