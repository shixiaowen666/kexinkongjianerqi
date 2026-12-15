package org.dromara.trustspace.common.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.OssDTO;
import org.dromara.common.core.service.OssService;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.common.domain.TsAttachment;
import org.dromara.trustspace.common.mapper.TsAttachmentMapper;
import org.dromara.trustspace.common.service.AttachmentService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 通用附件服务实现
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class AttachmentServiceImpl implements AttachmentService {

    private final TsAttachmentMapper attachmentMapper;
    private final OssService ossService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void replace(String bizType, Long bizId, String bizField, List<Long> ossIds) {
        attachmentMapper.delete(Wrappers.<TsAttachment>lambdaQuery()
            .eq(TsAttachment::getBizType, bizType).eq(TsAttachment::getBizId, bizId).eq(TsAttachment::getBizField, bizField));
        if (ossIds == null || ossIds.isEmpty()) {
            return;
        }
        Map<Long, OssDTO> ossMap = ossMap(ossIds);
        int i = 0;
        for (Long ossId : ossIds) {
            attachmentMapper.insert(build(bizType, bizId, bizField, ossId, ossMap.get(ossId), i++));
        }
    }

    @Override
    public Long append(String bizType, Long bizId, String bizField, Long ossId) {
        Map<Long, OssDTO> ossMap = ossMap(List.of(ossId));
        Long cnt = attachmentMapper.selectCount(Wrappers.<TsAttachment>lambdaQuery()
            .eq(TsAttachment::getBizType, bizType).eq(TsAttachment::getBizId, bizId).eq(TsAttachment::getBizField, bizField));
        TsAttachment a = build(bizType, bizId, bizField, ossId, ossMap.get(ossId), cnt.intValue());
        attachmentMapper.insert(a);
        return a.getAttachmentId();
    }

    @Override
    public List<AttachmentVo> list(String bizType, Long bizId, String bizField) {
        List<TsAttachment> list = attachmentMapper.selectList(Wrappers.<TsAttachment>lambdaQuery()
            .eq(TsAttachment::getBizType, bizType).eq(TsAttachment::getBizId, bizId)
            .eq(StringUtils.isNotBlank(bizField), TsAttachment::getBizField, bizField)
            .orderByAsc(TsAttachment::getSortNo));
        return toVo(list);
    }

    @Override
    public Map<String, List<AttachmentVo>> listGrouped(String bizType, Long bizId) {
        return list(bizType, bizId, null).stream().collect(Collectors.groupingBy(AttachmentVo::getBizField, LinkedHashMap::new, Collectors.toList()));
    }

    @Override
    public Map<Long, Long> countByBizIds(String bizType, List<Long> bizIds) {
        if (bizIds == null || bizIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return attachmentMapper.selectList(Wrappers.<TsAttachment>lambdaQuery()
                .select(TsAttachment::getBizId).eq(TsAttachment::getBizType, bizType).in(TsAttachment::getBizId, bizIds))
            .stream().collect(Collectors.groupingBy(TsAttachment::getBizId, Collectors.counting()));
    }

    @Override
    public void removeByBiz(String bizType, Long bizId) {
        attachmentMapper.delete(Wrappers.<TsAttachment>lambdaQuery().eq(TsAttachment::getBizType, bizType).eq(TsAttachment::getBizId, bizId));
    }

    private Map<Long, OssDTO> ossMap(List<Long> ossIds) {
        List<OssDTO> dtos = ossService.selectByIds(ossIds.stream().map(String::valueOf).collect(Collectors.joining(",")));
        return dtos == null ? Collections.emptyMap() : dtos.stream().collect(Collectors.toMap(OssDTO::getOssId, Function.identity(), (a, b) -> a));
    }

    private TsAttachment build(String bizType, Long bizId, String bizField, Long ossId, OssDTO oss, int sort) {
        TsAttachment a = new TsAttachment();
        a.setBizType(bizType);
        a.setBizId(bizId);
        a.setBizField(bizField);
        a.setOssId(ossId);
        a.setSortNo(sort);
        if (oss != null) {
            a.setFileName(oss.getOriginalName());
            a.setFileSuffix(oss.getFileSuffix());
        }
        return a;
    }

    private List<AttachmentVo> toVo(List<TsAttachment> list) {
        if (list.isEmpty()) {
            return Collections.emptyList();
        }
        Map<Long, OssDTO> ossMap = ossMap(list.stream().map(TsAttachment::getOssId).distinct().collect(Collectors.toList()));
        return list.stream().map(a -> {
            AttachmentVo v = new AttachmentVo();
            v.setAttachmentId(a.getAttachmentId());
            v.setBizField(a.getBizField());
            v.setOssId(a.getOssId());
            v.setFileName(a.getFileName());
            v.setFileSize(a.getFileSize());
            v.setFileSuffix(a.getFileSuffix());
            v.setSortNo(a.getSortNo());
            v.setCreateTime(a.getCreateTime());
            OssDTO oss = ossMap.get(a.getOssId());
            if (oss != null) {
                v.setUrl(oss.getUrl());
                if (v.getFileName() == null) {
                    v.setFileName(oss.getOriginalName());
                }
            }
            return v;
        }).collect(Collectors.toList());
    }
}
