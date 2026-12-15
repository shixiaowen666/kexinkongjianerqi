package org.dromara.trustspace.space.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.space.domain.TsSpaceMember;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 空间成员 Vo
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSpaceMember.class)
public class TsSpaceMemberVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long memberId;
    private Long spaceId;
    private Long userId;
    private String userName;
    /** 掩码 */
    private String phone;
    private Long deptId;
    private String deptName;
    private String memberRole;
    private String status;
    private Date joinTime;
    private String remark;
    /** 是否空间负责人（不可移除） */
    private Boolean owner;
}
