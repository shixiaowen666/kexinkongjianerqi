package org.dromara.trustspace.portal.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.partner.domain.TsPartnerApply;
import org.dromara.trustspace.partner.mapper.TsPartnerApplyMapper;
import org.dromara.trustspace.portal.domain.bo.TsPortalJoinBo;
import org.dromara.trustspace.portal.domain.vo.TsPortalJoinVo;
import org.dromara.trustspace.portal.service.ITsPortalJoinService;
import org.dromara.trustspace.portal.service.support.PortalSupport;
import org.dromara.trustspace.space.domain.TsSpace;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 门户入驻申请实现：编号 RZ+日期、附件 PARTNER_APPLY(license/cert)、审批日志 SUBMIT、待办给 ts_admin
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsPortalJoinServiceImpl implements ITsPortalJoinService {

    private static final String BIZ = TsConstants.ApproveBiz.PARTNER_APPLY;
    private static final String ROUTE_AUDIT = "/space-admin/eco/entry";
    private static final Set<String> SUBJECT_TYPES = Set.of("DATA_SERVICE", "DATA_TRADER", "THIRD_PARTY", "EXPERT");
    private static final Set<String> ROLES = Set.of("SELLER", "SERVICE_PROVIDER", "BUYER");

    private final TsPartnerApplyMapper applyMapper;
    private final PortalSupport support;
    private final BizNoService bizNoService;
    private final AttachmentService attachmentService;
    private final ApproveLogService approveLogService;
    private final TodoService todoService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long submit(TsPortalJoinBo bo) {
        TsSpace space = bo.getSpaceId() != null ? support.requireEffective(bo.getSpaceId()) : support.resolve(bo.getSlug());
        if (!SUBJECT_TYPES.contains(bo.getSubjectType())) {
            throw new ServiceException("主体类型取值非法");
        }
        if (!ROLES.contains(bo.getApplyRole())) {
            throw new ServiceException("申请身份取值非法");
        }
        for (String ind : bo.getIndustryCodes()) {
            if (!IndustryEnum.isValid(ind)) {
                throw new ServiceException("所属行业取值非法：" + ind);
            }
        }
        if (bo.getLicenseOssIds() == null || bo.getLicenseOssIds().isEmpty()) {
            throw new ServiceException("请上传营业执照");
        }
        boolean dup = applyMapper.exists(Wrappers.<TsPartnerApply>lambdaQuery()
            .eq(TsPartnerApply::getSpaceId, space.getSpaceId())
            .eq(TsPartnerApply::getCreditCode, bo.getCreditCode())
            .eq(TsPartnerApply::getAuditStatus, "PENDING"));
        if (dup) {
            throw new ServiceException("该主体在本空间已有待审核的入驻申请，请勿重复提交");
        }
        Long userId = LoginHelper.getUserId();
        TsPartnerApply e = new TsPartnerApply();
        e.setApplyNo(bizNoService.nextDaily(TsConstants.SeqKey.PARTNER_APPLY));
        e.setSpaceId(space.getSpaceId());
        e.setSubjectName(bo.getSubjectName().trim());
        e.setCreditCode(bo.getCreditCode().trim().toUpperCase());
        e.setSubjectType(bo.getSubjectType());
        e.setApplyRole(bo.getApplyRole());
        e.setIndustryCodes(String.join(",", bo.getIndustryCodes()));
        e.setRegisterCapital(bo.getRegisterCapital());
        e.setEstablishDate(bo.getEstablishDate());
        e.setLegalPerson(bo.getLegalPerson());
        e.setContactName(bo.getContactName());
        e.setContactPhone(bo.getContactPhone());
        e.setContactEmail(bo.getContactEmail());
        e.setRegisterAddress(bo.getRegisterAddress());
        e.setBusinessScope(bo.getBusinessScope());
        e.setCapabilityDesc(bo.getCapabilityDesc());
        e.setJoinChannel("SELF");
        e.setJoinDesc(bo.getJoinDesc());
        e.setAuditStatus("PENDING");
        e.setApplyTime(new Date());
        e.setApplyUserId(userId);
        applyMapper.insert(e);
        attachmentService.replace(TsConstants.AttachBiz.PARTNER_APPLY, e.getApplyId(), "license", bo.getLicenseOssIds());
        if (bo.getCertOssIds() != null && !bo.getCertOssIds().isEmpty()) {
            attachmentService.replace(TsConstants.AttachBiz.PARTNER_APPLY, e.getApplyId(), "cert", bo.getCertOssIds());
        }
        approveLogService.record(BIZ, e.getApplyId(), "提交入驻申请", ApproveActionEnum.SUBMIT, "UNSUBMITTED", "PENDING", null);
        todoService.createForRole(TsConstants.EndType.SPACE, space.getSpaceId(), "PARTNER_APPLY",
            "「" + e.getSubjectName() + "」入驻申请待审核", BIZ, e.getApplyId(), e.getApplyNo(),
            ROUTE_AUDIT, "ts:partnerApply:approve", "ts_admin", userId);
        return e.getApplyId();
    }

    @Override
    public List<TsPortalJoinVo> mine(String slug) {
        TsSpace space = support.resolve(slug);
        Long userId = LoginHelper.getUserId();
        List<TsPartnerApply> list = applyMapper.selectList(Wrappers.<TsPartnerApply>lambdaQuery()
            .eq(TsPartnerApply::getSpaceId, space.getSpaceId())
            .and(w -> w.eq(TsPartnerApply::getApplyUserId, userId).or().eq(TsPartnerApply::getCreateBy, userId))
            .orderByDesc(TsPartnerApply::getApplyTime));
        return list.stream().map(a -> {
            TsPortalJoinVo v = new TsPortalJoinVo();
            v.setApplyId(a.getApplyId());
            v.setApplyNo(a.getApplyNo());
            v.setSpaceId(a.getSpaceId());
            v.setSpaceName(space.getSpaceName());
            v.setSubjectName(a.getSubjectName());
            v.setCreditCode(MaskUtils.creditCode(a.getCreditCode()));
            v.setSubjectType(a.getSubjectType());
            v.setApplyRole(a.getApplyRole());
            v.setIndustryCodes(a.getIndustryCodes());
            v.setLegalPerson(a.getLegalPerson());
            v.setContactName(a.getContactName());
            v.setContactPhone(MaskUtils.phone(a.getContactPhone()));
            v.setContactEmail(MaskUtils.email(a.getContactEmail()));
            v.setAuditStatus(a.getAuditStatus());
            v.setRejectReason(a.getRejectReason());
            v.setAuditTime(a.getAuditTime());
            v.setApplyTime(a.getApplyTime());
            v.setQualifications(attachmentService.list(TsConstants.AttachBiz.PARTNER_APPLY, a.getApplyId(), null));
            v.setLogs(approveLogService.list(BIZ, a.getApplyId()));
            return v;
        }).collect(Collectors.toList());
    }
}
