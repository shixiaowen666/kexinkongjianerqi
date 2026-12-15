package org.dromara.trustspace.shelf.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;
import java.util.Date;

/**
 * 在架对象 ts_shelf_item（架构师预置实体，W1 复用）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_shelf_item")
public class TsShelfItem extends BaseEntity {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long itemId;
    private Long spaceId;
    private String objType;
    private Long objId;
    private String objCode;
    private String objName;
    private Long subjectId;
    private String subjectName;
    private String productVersion;
    private String shelfDesc;
    /** ON / OFF / AUDITING */
    private String shelfStatus;
    private Date shelfTime;
    private Date offTime;
    private Long shelfUserId;
    private String shelfUserName;
    private Long lastApplyId;
}
