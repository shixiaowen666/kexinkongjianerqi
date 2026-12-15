package org.dromara.trustspace.project.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.project.domain.TsProjectMember;

import java.io.Serial;
import java.io.Serializable;

/**
 * 项目成员视图对象
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProjectMember.class)
public class TsProjectMemberVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long projectId;
    private Long userId;
    private String userName;
    private String roleName;
}
