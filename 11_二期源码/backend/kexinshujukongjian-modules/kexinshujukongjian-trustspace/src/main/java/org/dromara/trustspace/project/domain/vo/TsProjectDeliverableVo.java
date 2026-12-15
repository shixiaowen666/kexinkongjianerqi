package org.dromara.trustspace.project.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.project.domain.TsProjectDeliverable;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * TsProjectDeliverable 视图对象
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsProjectDeliverable.class)
public class TsProjectDeliverableVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long deliverableId;
    private Long projectId;
    private String deliverableType;
    private String title;
    private Long ossId;
    private String description;
    private Long uploadUserId;
    private String uploadUserName;
    private Date uploadTime;
    private /** 同标题版本号（按上传时间升序 1..n） */ Integer version;
    private String fileName;
    private String url;
}
