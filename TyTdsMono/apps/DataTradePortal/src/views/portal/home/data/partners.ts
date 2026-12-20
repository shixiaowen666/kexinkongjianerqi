/**
 * 标题：         partners.ts
 * 功能：         首页「合作伙伴」Logo 清单（name → 图片路径 + 官网跳转链接）
 * 说明：         2026-12-11 起首页合作伙伴 Logo 全量更新为新版素材共 30 家（透明底白色原图，不做黑白反相）；
 *                图片位于 assets/images/home/partners/，文件名沿用 partner-序号.png；
 *                manifest.json 字段：name 名称 / file 图片文件 / url 官网链接（空串表示无官网，组件不渲染跳转）
 * 当前版本：     1.8
 * 创建人：       沈鑫
 * 创建信息：     Created by 沈鑫 on 2026-12-03
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：创建：首页深紫改版合作伙伴数据
 *   -  2026-12-07：28 张 Logo 由 74~108px 宽原始小图放大重建为 4 倍高清 PNG（Lanczos + 轻锐化，保留透明通道），高分屏 DPR=2 下不再被浏览器拉伸发虚
 *   -  2026-12-07：Logo 全量替换为生产站生态合作模块的 30 家（360×152 官方素材，新增 清雁科技/晋能控股 等）；manifest 增加 url 字段记录各伙伴官网，供组件渲染跳转链接；30 张素材统一重制为透明底黑白 PNG（白/近白底按亮度转 alpha，国家电网/金宁汇科技深底白字按背景反相提取，铜牛信息贴边装饰线去除），partner-30 由 JPG 转 PNG 并同步 manifest
 *   -  2026-12-09：暂不开放合作伙伴跳转，组装时强制 link 为空（保留 manifest 官网 url 与原始 return 行，恢复时取消注释即可）；30 张 Logo 按 alpha 裁剪透明留白（四周保留 4px），消除轮播中 Logo 周围空白过大
 *   -  2026-12-10：合作伙伴 Logo 换新并精简为 14 家（中国电信/中国移动/中国联通/国家电网/太原煤炭交易中心/中国质量认证中心/信永中和/清雁科技/华新燃气/太重集团/比特信安/毕马威/大成律所/浪潮），直接使用新图原样（透明底白色，不转黑色、不裁剪、不放大）；删除其余 16 家旧 Logo 文件及 manifest 记录
 *   -  2026-12-11：首页合作伙伴 Logo 全量更新为新版素材，数量由 14 家扩至 30 家；新增 华炬律所/光大银行/晋能控股/华扬集团 等 16 家，partner-25 由「大成 DENTONS」（源 24-华炬律所 3.png）落位，manifest 同步重建并保留官网 url（暂不开放跳转，link 仍强制为空）
 */
import manifest from '../../../../assets/images/home/partners/manifest.json';

/** 所有伙伴 Logo 图片（key 为文件路径，value 为 Vite 处理后的 URL） */
const logoModules = import.meta.glob('../../../../assets/images/home/partners/*.{png,jpg}', { eager: true, import: 'default' }) as Record<
  string,
  string
>;

export interface PortalPartner {
  name: string;
  logo: string;
  /** 官网跳转链接；空串表示无官网（对齐生产站数据），组件据此决定是否渲染为 <a> */
  link: string;
}

/** 按 manifest 顺序组装，找不到图片时跳过 */
export const PARTNERS: PortalPartner[] = (manifest as { name: string; file: string; url?: string }[])
  .map((item) => {
    const key = Object.keys(logoModules).find((k) => k.endsWith(`/${item.file}`));
    // 暂不开放跳转：强制 link 为空，组件将全部伙伴渲染为普通 div（仅展示 Logo）；恢复时还原下一行即可，manifest 的 url 保留未动
    // return { name: item.name, logo: key ? logoModules[key] : '', link: item.url || '' };
    return { name: item.name, logo: key ? logoModules[key] : '', link: '' };
  })
  .filter((p) => !!p.logo);
