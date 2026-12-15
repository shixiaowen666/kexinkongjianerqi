package org.dromara.trustspace.project.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 项目成员 ts_project_member（≤20）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_project_member")
public class TsProjectMember implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long id;
    private Long projectId;
    private Long userId;
    private String userName;
    private String roleName;
}
