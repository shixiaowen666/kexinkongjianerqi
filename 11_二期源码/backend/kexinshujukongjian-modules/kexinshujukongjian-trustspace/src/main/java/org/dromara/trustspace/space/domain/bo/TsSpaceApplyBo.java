package org.dromara.trustspace.space.domain.bo;

import io.github.linpeilie.annotations.AutoMapper;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.core.xss.Xss;
import org.dromara.trustspace.space.domain.TsSpaceApply;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 子空间创建申请业务对象（新建 / 编辑 / 保存草稿 / 提交 共用）
 * <p>
 * 校验分组：AddGroup=保存草稿（仅名称、编码必填）；EditGroup=正式提交（全部必填项）
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSpaceApply.class, reverseConvertGenerate = false)
public class TsSpaceApplyBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 申请 ID：新建提交时为空；编辑草稿/驳回后重新提交时携带（服务层按是否为空分支处理） */
    private Long applyId;

    @Xss(message = "空间名称不能包含脚本字符")
    @NotBlank(message = "空间名称不能为空", groups = {AddGroup.class, EditGroup.class})
    @Size(min = 2, max = 30, message = "空间名称 2–30 字", groups = {AddGroup.class, EditGroup.class})
    private String spaceName;

    @NotBlank(message = "空间编码不能为空", groups = {AddGroup.class, EditGroup.class})
    @Pattern(regexp = "^[A-Z0-9]{4,20}$", message = "空间编码须为 4–20 位大写字母与数字", groups = {AddGroup.class, EditGroup.class})
    private String spaceCode;

    @NotBlank(message = "所属行业不能为空", groups = EditGroup.class)
    private String industryCode;

    private String templateCode;

    @Size(max = 100, message = "运营主体不超过 100 字")
    private String operatorSubject;

    @NotNull(message = "空间负责人不能为空", groups = EditGroup.class)
    private Long ownerUserId;

    private String ownerName;

    @NotBlank(message = "负责人手机号不能为空", groups = EditGroup.class)
    @Pattern(regexp = "^1\\d{10}$", message = "手机号须为 11 位", groups = EditGroup.class)
    private String ownerPhone;

    private Date plannedOpenDate;

    @Size(max = 1000, message = "空间定位说明不超过 1000 字")
    private String positioning;

    @Size(max = 200, message = "空间简介不超过 200 字")
    private String intro;

    @Size(min = 2, max = 20, message = "门户标题 2–20 字", groups = EditGroup.class)
    private String portalTitle;

    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "主题配色须为十六进制色值", groups = EditGroup.class)
    private String themeColor;

    /** 运营方案附件 ossId 列表（PDF / Word / 图片，单个 ≤20MB，前端校验） */
    private List<Long> attachmentOssIds;
}
