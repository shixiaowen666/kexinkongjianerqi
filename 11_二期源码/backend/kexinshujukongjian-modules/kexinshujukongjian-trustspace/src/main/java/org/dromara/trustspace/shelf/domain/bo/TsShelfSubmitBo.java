package org.dromara.trustspace.shelf.domain.bo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * 发起上架 / 下架（单个或批量）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsShelfSubmitBo {
    private Long spaceId;
    @NotBlank(message = "对象类型不能为空")
    @Pattern(regexp = "RESOURCE|PRODUCT", message = "对象类型取值非法")
    private String objType;
    @NotEmpty(message = "请选择对象")
    @Size(max = 50, message = "单次最多 50 个")
    private List<Long> objIds;
    @NotBlank(message = "申请类型不能为空")
    @Pattern(regexp = "ON|OFF", message = "申请类型取值非法")
    private String applyType;
    @Size(max = 300, message = "上架说明 ≤300 字")
    private String shelfDesc;
    /** 证明材料 sys_oss.oss_id（≤5，pdf/jpg/png；批量提交时按申请逐条绑定同一组附件）— R5 台账 W1-R4-3 */
    @Size(max = 5, message = "证明材料最多 5 个")
    private List<Long> ossIds;
}
