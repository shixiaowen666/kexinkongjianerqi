package org.dromara.trustspace.report.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 报告 ts_report（任务成功后产出；文件在 OSS 或 dev 本地目录）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_report")
public class TsReport implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long reportId;
    private Long taskId;
    private String reportTitle;
    private String templateCode;
    private String periodValue;
    private String spaceScope;
    private Long spaceId;
    private String exportFormat;
    /** OSS 文件 ID（dev 本地落盘模式为空） */
    private Long ossId;
    private Long fileSize;
    private Integer pageCount;
    /** 正文结构 [{code,title}] */
    private String structureJson;
    private Long generateUserId;
    private String generateUserName;
    private Date generateTime;
    @TableLogic
    private String delFlag;
}
