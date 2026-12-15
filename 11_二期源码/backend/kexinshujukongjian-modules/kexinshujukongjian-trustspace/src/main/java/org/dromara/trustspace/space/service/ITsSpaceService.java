package org.dromara.trustspace.space.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.domain.bo.TsSpaceQueryBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceVo;

import java.util.List;

/**
 * 子空间服务
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsSpaceService {

    /** 分页（默认倒序；表头可按 spaceName / status / createTime 排序，白名单校验） */
    TableDataInfo<TsSpaceVo> page(TsSpaceQueryBo bo, PageQuery pageQuery);

    /** 导出即当前视图（不分页） */
    List<TsSpaceVo> listForExport(TsSpaceQueryBo bo);

    TsSpaceVo getById(Long spaceId);

    TsSpace getEntity(Long spaceId);

    TsSpaceVo getByCode(String spaceCode);

    /** 当前登录人有权限的子空间（下拉 / 切换空间用）：管理员全部；其他为本人负责 / 创建 / 成员 */
    List<TsSpaceVo> listMine();

    /** 已生效空间（门户 / 上架归属用） */
    List<TsSpaceVo> listEffective();

    boolean existsName(String spaceName, Long excludeSpaceId);

    boolean existsCode(String spaceCode, Long excludeSpaceId);

    /** 停用 / 启用 */
    void toggle(Long spaceId, boolean enable);

    /** 校验当前登录人对该空间有授权，否则抛异常 */
    void checkAccess(Long spaceId);

    /** 刷新建设进度-资源上架（有在架对象即完成；W1 上架成功后调用） */
    void refreshShelfProgress(Long spaceId);
}
