package org.dromara.trustspace.space.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 子空间成员 ts_space_member（审批通过时自动写入空间管理员；W1 负责成员管理弹窗）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_space_member")
public class TsSpaceMember extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long memberId;
    private Long spaceId;
    private Long userId;
    private String userName;
    private String phone;
    private Long deptId;
    private String memberRole;
    private String status;
    private Date joinTime;
    private String remark;
}
