/**
 * 标题：         types.ts
 * 功能：         Loading组件类型定义
 * 说明：         定义Loading组件的属性接口和实例方法接口，支持全屏和局部loading模式
 * 当前版本：     1.0
 * 开发信息：     Created by 李杰 2026-07-24
 * 修改记录：
 * 修改人：        李杰
 *   -  2026-07-24：创建Loading组件类型定义文件，定义LoadingProps和LoadingInstance接口
 */

/** Loading组件Props */
export interface LoadingProps {
  /** 是否显示loading */
  visible?: boolean;
  /** 是否全屏显示 */
  fullscreen?: boolean;
  /** 加载文本 */
  text?: string;
  /** 背景颜色 */
  background?: string;
  /** 自定义类名 */
  customClass?: string;
}

/** Loading实例方法 */
export interface LoadingInstance {
  /** 显示loading */
  show: () => void;
  /** 隐藏loading */
  hide: () => void;
  /** 设置loading文本 */
  setText: (text: string) => void;
}
