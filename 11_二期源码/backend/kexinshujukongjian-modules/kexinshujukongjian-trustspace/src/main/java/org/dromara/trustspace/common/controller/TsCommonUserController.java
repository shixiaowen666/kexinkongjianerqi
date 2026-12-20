package org.dromara.trustspace.common.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.stp.StpUtil;
import cn.hutool.http.HttpUtil;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.constant.SystemConstants;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.mybatis.helper.DataPermissionHelper;
import org.dromara.common.security.config.properties.Phase1AuthProperties;
import org.dromara.common.web.core.BaseController;
import org.dromara.system.domain.SysUser;
import org.dromara.system.domain.vo.SysUserVo;
import org.dromara.system.mapper.SysUserMapper;
import org.dromara.trustspace.common.domain.vo.TsUserOptionVo;
import org.dromara.trustspace.common.util.MaskUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 二期公共：人员选项（下拉选择）
 * <p>
 * 与 /system/user/list 的区别：仅需登录；忽略部门数据权限；只返回在用账号的非敏感字段；最多 50 条。
 * 供空间负责人、任务指派、商机协同人等所有「选人」场景复用，业务角色无需被授予系统用户管理权限。
 *
 * @author 蚂蚁
 * @since 2026-12-11
 */
@RestController
@RequiredArgsConstructor
@Slf4j
@RequestMapping("/trustspace/common/user")
public class TsCommonUserController extends BaseController {

    private static final int MAX_LIMIT = 50;

    private final SysUserMapper userMapper;
    private final Phase1AuthProperties phase1AuthProperties;

    /**
     * 人员选项搜索
     *
     * @param keyword   姓名 / 账号 / 手机号 模糊
     * @param userIds   指定 ID 回显（逗号分隔），与 keyword 二选一
     * @param withPhone 是否返回完整手机号（仅持有运营权限者生效）
     * @param limit     条数上限（默认 20，最大 50）
     */
    @SaCheckLogin
    @GetMapping("/options")
    public R<List<TsUserOptionVo>> options(@RequestParam(required = false) String keyword,
                                           @RequestParam(required = false) String userIds,
                                           @RequestParam(required = false, defaultValue = "false") boolean withPhone,
                                           @RequestParam(required = false, defaultValue = "20") int limit) {
        int size = Math.max(1, Math.min(limit, MAX_LIMIT));
        List<Long> ids = StringUtils.isBlank(userIds) ? List.of()
            : Arrays.stream(userIds.split(",")).map(String::trim).filter(StringUtils::isNumeric).map(Long::valueOf).toList();
        boolean canSeePhone = withPhone && (StpUtil.hasPermission("ts:space:list") || StpUtil.hasPermission("ts:spaceApply:add"));
        List<SysUserVo> users = DataPermissionHelper.ignore(() -> userMapper.selectVoList(Wrappers.<SysUser>lambdaQuery()
            .select(SysUser::getUserId, SysUser::getUserName, SysUser::getNickName, SysUser::getDeptId, SysUser::getPhonenumber)
            .eq(SysUser::getStatus, SystemConstants.NORMAL)
            .in(!ids.isEmpty(), SysUser::getUserId, ids)
            .and(StringUtils.isNotBlank(keyword), w -> w.like(SysUser::getNickName, keyword)
                .or().like(SysUser::getUserName, keyword)
                .or().like(SysUser::getPhonenumber, keyword))
            .orderByAsc(SysUser::getDeptId).orderByAsc(SysUser::getUserId)
            .last("limit " + size)));
        return R.ok(users.stream().map(u -> {
            TsUserOptionVo vo = new TsUserOptionVo();
            vo.setUserId(u.getUserId());
            vo.setUserName(u.getUserName());
            vo.setNickName(u.getNickName());
            vo.setDeptId(u.getDeptId());
            vo.setDeptName(u.getDeptName());
            vo.setPhoneMasked(MaskUtils.phone(u.getPhonenumber()));
            vo.setPhonenumber(canSeePhone ? u.getPhonenumber() : null);
            return vo;
        }).collect(Collectors.toList()));
    }

    /**
     * 获取一期全量用户列表（空间负责人等选人场景）
     * <p>
     * 数据来源：一期后端 {@code GET /system/user/list-users}，返回 userId、userName、nickName、phonenumber。
     */
    @SaCheckLogin
    @GetMapping("/list-users")
    public R<List<TsUserOptionVo>> listUsers() {
        String url = phase1AuthProperties.getBaseUrl() + "/system/user/list-users";
        try {
            String body = HttpUtil.get(url, (int) phase1AuthProperties.getReadTimeoutMs());
            JsonNode root = JsonUtils.getObjectMapper().readTree(body);
            if (root.path("code").asInt() != 200) {
                return R.fail(root.path("msg").asText("获取一期用户列表失败"));
            }
            List<TsUserOptionVo> list = new ArrayList<>();
            for (JsonNode node : root.path("data")) {
                if (node.path("userId").isMissingNode() || node.path("userId").isNull()) {
                    continue;
                }
                TsUserOptionVo vo = new TsUserOptionVo();
                vo.setUserId(node.path("userId").asLong());
                vo.setUserName(node.path("userName").asText(""));
                vo.setNickName(node.path("nickName").asText(""));
                vo.setPhonenumber(node.path("phonenumber").asText(""));
                list.add(vo);
            }
            return R.ok(list);
        } catch (Exception e) {
            log.error("调用一期用户列表接口失败: {}", url, e);
            return R.fail("获取一期用户列表失败");
        }
    }
}
