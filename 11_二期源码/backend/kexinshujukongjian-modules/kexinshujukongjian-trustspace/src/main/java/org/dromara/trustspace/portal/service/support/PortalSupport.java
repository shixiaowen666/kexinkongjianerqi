package org.dromara.trustspace.portal.service.support;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.constant.HttpStatus;
import org.dromara.common.core.domain.dto.OssDTO;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.OssService;
import org.dromara.common.core.utils.ServletUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.redis.utils.RedisUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.enums.SpaceStatusEnum;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.mapper.TsSpaceMapper;
import org.redisson.api.RateType;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 门户公共支撑：slug → 已生效空间解析、OSS 地址批量换取、匿名限流
 * <p>
 * TODO(架构师已知悉)：交易大厅筛选/排序目前在内存中完成（每空间在架对象百级以内，单次加载 ≤ 数百行）；
 * 当单空间在架对象超过约 2000 条或接口 P95 > 300ms 时，改为 SQL 侧过滤（ts_shelf_item ⋈ 一期镜像 / 远程分页）。
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class PortalSupport {

    private final TsSpaceMapper spaceMapper;
    private final OssService ossService;

    /**
     * 按门户路径段解析空间：先按 space_code，再按 industry_code 兜底；仅已生效空间可访问。
     * 预览模式（preview=true 且已登录）允许访问已停用空间。
     */
    public TsSpace resolve(String slug, boolean preview) {
        if (StringUtils.isBlank(slug) || !slug.matches("^[A-Za-z0-9]{1,20}$")) {
            throw new ServiceException("空间不存在", HttpStatus.NOT_FOUND);
        }
        String code = slug.trim().toUpperCase();
        TsSpace space = spaceMapper.selectOne(Wrappers.<TsSpace>lambdaQuery().eq(TsSpace::getSpaceCode, code).last("limit 1"));
        if (space == null) {
            space = spaceMapper.selectOne(Wrappers.<TsSpace>lambdaQuery().eq(TsSpace::getIndustryCode, code)
                .eq(TsSpace::getStatus, SpaceStatusEnum.EFFECTIVE.getCode()).orderByAsc(TsSpace::getSortNo).last("limit 1"));
        }
        if (space == null) {
            throw new ServiceException("空间不存在", HttpStatus.NOT_FOUND);
        }
        boolean effective = SpaceStatusEnum.EFFECTIVE.getCode().equals(space.getStatus());
        if (!effective) {
            boolean canPreview = preview && LoginHelper.isLogin();
            if (!canPreview) {
                throw new ServiceException(SpaceStatusEnum.DISABLED.getCode().equals(space.getStatus()) ? "该空间已停用" : "空间不存在",
                    HttpStatus.NOT_FOUND);
            }
        }
        return space;
    }

    public TsSpace resolve(String slug) {
        return resolve(slug, false);
    }

    /** 按空间 ID 取已生效空间 */
    public TsSpace requireEffective(Long spaceId) {
        TsSpace space = spaceId == null ? null : spaceMapper.selectById(spaceId);
        if (space == null || !SpaceStatusEnum.EFFECTIVE.getCode().equals(space.getStatus())) {
            throw new ServiceException("空间不存在或未生效", HttpStatus.NOT_FOUND);
        }
        return space;
    }

    /** ossId → url（忽略取不到的） */
    public Map<Long, String> ossUrlMap(Collection<Long> ossIds) {
        if (ossIds == null) {
            return Collections.emptyMap();
        }
        List<Long> ids = ossIds.stream().filter(Objects::nonNull).distinct().collect(Collectors.toList());
        if (ids.isEmpty()) {
            return Collections.emptyMap();
        }
        try {
            List<OssDTO> dtos = ossService.selectByIds(ids.stream().map(String::valueOf).collect(Collectors.joining(",")));
            if (dtos == null) {
                return Collections.emptyMap();
            }
            return dtos.stream().filter(d -> d.getOssId() != null && d.getUrl() != null)
                .collect(Collectors.toMap(OssDTO::getOssId, OssDTO::getUrl, (a, b) -> a));
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    public String ossUrl(Long ossId) {
        return ossId == null ? null : ossUrlMap(List.of(ossId)).get(ossId);
    }

    /** 匿名写接口限流：同 IP 每 window 秒最多 limit 次 */
    public void checkRate(String action, int limit, int windowSeconds) {
        String ip;
        try {
            ip = ServletUtils.getClientIP();
        } catch (Exception e) {
            ip = "unknown";
        }
        String key = "ts:portal:rate:" + action + ":" + ip;
        try {
            long left = RedisUtils.rateLimiter(key, RateType.OVERALL, limit, windowSeconds);
            if (left == -1) {
                throw new ServiceException("操作过于频繁，请稍后再试");
            }
        } catch (ServiceException e) {
            throw e;
        } catch (Exception ignore) {
            // Redis 不可用时不阻断业务
        }
    }

    /** 逗号分隔 → 列表 */
    public static List<String> split(String csv) {
        if (StringUtils.isBlank(csv)) {
            return new ArrayList<>();
        }
        return Arrays.stream(csv.split("[,，;；]")).map(String::trim).filter(StringUtils::isNotBlank).collect(Collectors.toList());
    }
}
