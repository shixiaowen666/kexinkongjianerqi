package org.dromara.trustspace.reslib.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.trustspace.reslib.domain.TsSolution;

import java.util.List;

/**
 * 场景解决方案新建 / 编辑 Bo
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSolution.class, reverseConvertGenerate = false)
public class TsSolutionBo {

    private Long solutionId;
    private Long spaceId;
    @NotBlank(message = "方案名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 60, message = "方案名称 2–60 字", groups = {AddGroup.class, EditGroup.class})
    private String solutionName;
    @NotBlank(message = "所属行业不能为空", groups = {AddGroup.class, EditGroup.class})
    private String industryCode;
    @NotBlank(message = "场景概述不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 20, max = 1000, message = "场景概述 20–1000 字", groups = {AddGroup.class, EditGroup.class})
    private String sceneSummary;
    @NotBlank(message = "解决思路不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 20, max = 2000, message = "解决思路 20–2000 字", groups = {AddGroup.class, EditGroup.class})
    private String approach;
    private Long archOssId;
    @Size(max = 1000, message = "落地案例 ≤1000 字", groups = {AddGroup.class, EditGroup.class})
    private String caseDesc;
    /** 一期产品 ID，≤20 */
    @Size(max = 20, message = "所用数据产品最多 20 个", groups = {AddGroup.class, EditGroup.class})
    private List<Long> productIds;
    /** 一期资源 ID，≤20 */
    @Size(max = 20, message = "所用数据资源最多 20 个", groups = {AddGroup.class, EditGroup.class})
    private List<Long> resourceIds;
    /** 方案附件 ossId，≤10 */
    @Size(max = 10, message = "方案附件最多 10 个", groups = {AddGroup.class, EditGroup.class})
    private List<Long> attachmentIds;
}
