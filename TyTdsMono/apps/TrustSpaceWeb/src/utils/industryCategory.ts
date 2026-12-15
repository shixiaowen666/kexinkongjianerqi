/*
 * 标题：      industryCategory.ts
 * 功能：      行业分类数据转换与勾选联动工具
 * 说明：      供 IndustryCategorySidebar / Cascader 共用
 * 开发信息：   Created by 郭旭东 2026-06-25
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-16
 * 修改内容：      resolveIndustryCategoryDisplayLabel 空值由“-”改为“无”
 */
import type { IndustryCategoryVO } from '@/api/industryCategory/types';
import { handleTree } from '@/utils/ruoyi';
import type {
  IndustryCategoryCascaderOption,
  IndustryCategoryCheckState,
  IndustryCategoryOption,
  IndustryCategoryTreeNode
} from '@/types/industryCategory';

/** 将嵌套或扁平的接口节点拍平为列表 */
const flattenIndustryCategoryVoList = (rows: IndustryCategoryVO[] = []): IndustryCategoryVO[] => {
  const result: IndustryCategoryVO[] = [];

  const walk = (nodes: IndustryCategoryVO[]) => {
    nodes.forEach((node) => {
      if (node?.id == null) {
        return;
      }

      const { children, ...rest } = node;
      result.push({ ...rest });

      if (Array.isArray(children) && children.length) {
        walk(children.filter((child) => child?.id != null));
      }
    });
  };

  walk(rows);
  return result;
};

/** 规范化接口数据为树形结构（兼容嵌套 children 与 parentId 扁平列表） */
const normalizeIndustryCategoryRows = (rows: IndustryCategoryVO[] = []): IndustryCategoryVO[] => {
  if (!rows.length) {
    return [];
  }

  const flatList = flattenIndustryCategoryVoList(rows);
  if (!flatList.length) {
    return [];
  }

  return handleTree<IndustryCategoryVO>(flatList, 'id', 'parentId', 'children');
};

/** 仅提取一级分类（不含子级） */
export const transformIndustryCategoryTopLevel = (rows: IndustryCategoryVO[] = []): IndustryCategoryOption[] => {
  const treeRows = normalizeIndustryCategoryRows(rows);

  return treeRows.map((item) => ({
    label: item.name,
    value: item.code || item.id
  }));
};

/** 将行业分类转为树形侧栏数据 */
export const transformIndustryCategoryTree = (rows: IndustryCategoryVO[] = []): IndustryCategoryTreeNode[] => {
  const treeRows = normalizeIndustryCategoryRows(rows);

  const mapNode = (node: IndustryCategoryVO, level: number): IndustryCategoryTreeNode => {
    const item: IndustryCategoryTreeNode = {
      label: node.name,
      value: node.code || node.id,
      level
    };

    if (node.children?.length) {
      item.children = node.children.map((child) => mapNode(child, level + 1));
    }

    return item;
  };

  return treeRows.map((node) => mapNode(node, 1));
};

/** 按最大展示层级裁剪树（undefined 表示展示全部层级） */
export const filterIndustryCategoryTreeByMaxLevel = (nodes: IndustryCategoryTreeNode[], maxLevel?: number): IndustryCategoryTreeNode[] => {
  if (!maxLevel || maxLevel < 1) {
    return nodes;
  }

  return nodes.map((node) => ({
    ...node,
    children: node.level >= maxLevel || !node.children?.length ? undefined : filterIndustryCategoryTreeByMaxLevel(node.children, maxLevel)
  }));
};

/** 扁平化树节点（用于 loaded 事件等） */
export const flattenIndustryCategoryTree = (nodes: IndustryCategoryTreeNode[] = []): IndustryCategoryOption[] => {
  const result: IndustryCategoryOption[] = [];

  const walk = (items: IndustryCategoryTreeNode[]) => {
    items.forEach((node) => {
      result.push({ label: node.label, value: node.value });
      if (node.children?.length) {
        walk(node.children);
      }
    });
  };

  walk(nodes);
  return result;
};

/** 根据 value 在树中查找节点 */
export const findIndustryCategoryTreeNode = (nodes: IndustryCategoryTreeNode[], value: string): IndustryCategoryTreeNode | null => {
  for (const node of nodes) {
    if (node.value === value) {
      return node;
    }
    if (node.children?.length) {
      const matched = findIndustryCategoryTreeNode(node.children, value);
      if (matched) {
        return matched;
      }
    }
  }
  return null;
};

/** 收集节点及其全部后代 value */
export const collectIndustryCategoryDescendantValues = (node: IndustryCategoryTreeNode): string[] => {
  const values = [node.value];
  node.children?.forEach((child) => {
    values.push(...collectIndustryCategoryDescendantValues(child));
  });
  return values;
};

/** 收集节点在展示层级限制下，应参与 v-model 的最底层 value */
export const collectIndustryCategoryOutputValues = (node: IndustryCategoryTreeNode, maxLevel?: number): string[] => {
  if (!maxLevel || maxLevel < 1) {
    if (!node.children?.length) {
      return [node.value];
    }

    const values: string[] = [];
    const walk = (nodes: IndustryCategoryTreeNode[]) => {
      nodes.forEach((child) => {
        if (!child.children?.length) {
          values.push(child.value);
        } else {
          walk(child.children);
        }
      });
    };
    walk(node.children);
    return values;
  }

  if (node.level >= maxLevel || !node.children?.length) {
    return [node.value];
  }

  const values: string[] = [];
  const walk = (nodes: IndustryCategoryTreeNode[]) => {
    nodes.forEach((child) => {
      if (child.level === maxLevel || !child.children?.length) {
        values.push(child.value);
      } else if (child.children?.length) {
        walk(child.children);
      }
    });
  };
  walk(node.children);
  return values;
};

/** 当前节点是否为 v-model 输出节点（最底层可见节点） */
export const isIndustryCategoryOutputNode = (node: IndustryCategoryTreeNode, maxLevel?: number): boolean => {
  const outputValues = collectIndustryCategoryOutputValues(node, maxLevel);
  return outputValues.length === 1 && outputValues[0] === node.value;
};

/** 计算节点勾选状态（含半选） */
export const resolveIndustryCategoryCheckState = (
  node: IndustryCategoryTreeNode,
  selectedValues: Set<string>,
  maxLevel?: number
): IndustryCategoryCheckState => {
  const scopeValues = collectIndustryCategoryOutputValues(node, maxLevel);
  const selectedCount = scopeValues.filter((value) => selectedValues.has(value)).length;

  if (selectedCount === 0) {
    return 'unchecked';
  }
  if (selectedCount === scopeValues.length) {
    return 'checked';
  }
  return 'indeterminate';
};

/** 规范化选中值：仅保留最底层可见节点的 code */
export const normalizeIndustryCategorySelection = (
  tree: IndustryCategoryTreeNode[],
  selectedValues: Iterable<string>,
  maxLevel?: number
): string[] => {
  const selected = new Set(selectedValues);
  const output: string[] = [];

  const walk = (nodes: IndustryCategoryTreeNode[]) => {
    nodes.forEach((node) => {
      if (isIndustryCategoryOutputNode(node, maxLevel) && selected.has(node.value)) {
        output.push(node.value);
      }
      if (node.children?.length) {
        walk(node.children);
      }
    });
  };

  walk(tree);
  return output;
};

/**
 * 统计展示层级的选中条数
 * maxLevel 有值时：仅统计最深层（level === maxLevel）的选中数量；
 * 若某分支在展示树中无更深层级，则统计该分支最深可见节点
 */
export const countIndustryCategoryDisplaySelection = (
  displayTree: IndustryCategoryTreeNode[],
  selectedValues: Iterable<string>,
  maxLevel?: number
): number => {
  const selected = new Set(selectedValues);
  if (!selected.size || !displayTree.length) {
    return 0;
  }

  if (!maxLevel) {
    return selected.size;
  }

  const visibleNodes: IndustryCategoryTreeNode[] = [];
  const walk = (nodes: IndustryCategoryTreeNode[]) => {
    nodes.forEach((node) => {
      visibleNodes.push(node);
      if (node.children?.length) {
        walk(node.children);
      }
    });
  };
  walk(displayTree);

  return visibleNodes.filter((node) => {
    if (!selected.has(node.value)) {
      return false;
    }
    if (node.level === maxLevel) {
      return true;
    }
    return !node.children?.length && node.level < maxLevel;
  }).length;
};

/** 根据展开深度收集默认展开的节点 value */
export const collectIndustryCategoryExpandKeys = (nodes: IndustryCategoryTreeNode[], expandDepth: number, currentLevel = 1): string[] => {
  if (expandDepth <= 0 || currentLevel > expandDepth) {
    return [];
  }

  const keys: string[] = [];
  nodes.forEach((node) => {
    if (node.children?.length) {
      keys.push(node.value);
      keys.push(...collectIndustryCategoryExpandKeys(node.children, expandDepth, currentLevel + 1));
    }
  });
  return keys;
};

/**
 * 将行业分类树转为级联选择器数据（保留层级结构）
 * @param maxLevel 最多展示层数；不传或 <=0 表示展示全部层级
 */
export const transformIndustryCategoryCascaderOptions = (rows: IndustryCategoryVO[] = [], maxLevel?: number): IndustryCategoryCascaderOption[] => {
  const treeRows = normalizeIndustryCategoryRows(rows);
  const limit = maxLevel != null && maxLevel > 0 ? maxLevel : undefined;

  const mapNode = (node: IndustryCategoryVO, level = 1): IndustryCategoryCascaderOption => {
    const option: IndustryCategoryCascaderOption = {
      label: node.name,
      value: node.code || node.id,
      id: node.id
    };

    const canGoDeeper = limit == null || level < limit;
    if (canGoDeeper && node.children?.length) {
      option.children = node.children.map((child) => mapNode(child, level + 1));
    }

    return option;
  };

  return treeRows.map((node) => mapNode(node, 1));
};

/** 统一 id 比较（兼容 string / number） */
const normalizeIndustryCategoryId = (id: unknown): string | undefined => {
  if (typeof id === 'string' && id) {
    return id;
  }
  if (typeof id === 'number' && !Number.isNaN(id)) {
    return String(id);
  }
  return undefined;
};

const isSameIndustryCategoryId = (left: unknown, right: unknown): boolean => {
  const normalizedLeft = normalizeIndustryCategoryId(left);
  const normalizedRight = normalizeIndustryCategoryId(right);
  return normalizedLeft != null && normalizedRight != null && normalizedLeft === normalizedRight;
};

const isSameIndustryCategoryTarget = (node: IndustryCategoryCascaderOption, target: unknown): boolean => {
  const normalizedTarget = normalizeIndustryCategoryId(target);
  if (!normalizedTarget) {
    return false;
  }
  return node.value === normalizedTarget || node.id === normalizedTarget;
};

/** 在指定节点列表中查找至目标（code 或 id）的路径 */
const findIndustryCategoryPathInNodes = (options: IndustryCategoryCascaderOption[], target: unknown): string[] => {
  if (target == null || target === '') {
    return [];
  }

  for (const node of options) {
    if (isSameIndustryCategoryTarget(node, target)) {
      return [node.value];
    }
    if (node.children?.length) {
      const childPath = findIndustryCategoryPathInNodes(node.children, target);
      if (childPath.length) {
        return [node.value, ...childPath];
      }
    }
  }
  return [];
};

/** 根据末级分类 code / id 查找级联路径 */
export const findIndustryCategoryPath = (options: IndustryCategoryCascaderOption[], target: unknown): string[] => {
  return findIndustryCategoryPathInNodes(options, target);
};

/**
 * 根据一级 id + 末级 id 还原级联回显路径
 * 后端/草稿仅保存 industryType、industryTypeSmall，中间层级从树中补全
 */
export const resolveIndustryCategoryEchoPath = (options: IndustryCategoryCascaderOption[], topId: unknown, leafId: unknown): string[] => {
  const hasLeafTarget = leafId != null && leafId !== '';
  const hasTopTarget = topId != null && topId !== '';

  if (!hasLeafTarget) {
    if (!hasTopTarget) {
      return [];
    }
    const topNode = options.find((node) => isSameIndustryCategoryTarget(node, topId));
    return topNode ? [topNode.value] : [];
  }

  if (hasTopTarget && (topId === leafId || isSameIndustryCategoryId(topId, leafId))) {
    const path = findIndustryCategoryPath(options, leafId);
    return path.length ? [path[0]] : [];
  }

  const fullPath = findIndustryCategoryPath(options, leafId);
  if (fullPath.length) {
    const topNode = options.find((node) => node.value === fullPath[0]);
    if (!hasTopTarget || (topNode && isSameIndustryCategoryTarget(topNode, topId))) {
      return fullPath;
    }
  }

  if (hasTopTarget) {
    const topNode = options.find((node) => isSameIndustryCategoryTarget(node, topId));
    if (topNode) {
      if (isSameIndustryCategoryTarget(topNode, leafId)) {
        return [topNode.value];
      }
      const subPath = findIndustryCategoryPathInNodes(topNode.children ?? [], leafId);
      if (subPath.length) {
        return [topNode.value, ...subPath];
      }
    }
  }

  return fullPath;
};

/** 从接口响应中提取分类列表 */
export const extractIndustryCategoryRows = (res: {
  rows?: IndustryCategoryVO[];
  data?: IndustryCategoryVO[] | { rows?: IndustryCategoryVO[] };
}): IndustryCategoryVO[] => {
  if (Array.isArray(res.rows) && res.rows.length) {
    return res.rows;
  }

  if (Array.isArray(res.data)) {
    return res.data;
  }

  if (res.data && Array.isArray(res.data.rows)) {
    return res.data.rows;
  }

  return res.rows ?? [];
};

/** 根据级联路径解析查询用的行业分类值（优先 code，其次 name） */
export const resolveIndustryCategoryQueryValue = (rows: IndustryCategoryVO[] = [], path?: string[] | null): string => {
  if (!path?.length) {
    return '';
  }

  const leafCode = path[path.length - 1];
  const flatList = flattenIndustryCategoryVoList(rows);
  const node = flatList.find((item) => item.code === leafCode || item.id === leafCode);
  return node?.code || node?.name || leafCode;
};

/** 列表/详情展示：优先按 code/id 匹配名称，否则原样展示接口返回值；空为「无」 */
export const resolveIndustryCategoryDisplayLabel = (rows: IndustryCategoryVO[] = [], value?: unknown): string => {
  if (value == null || value === '') {
    return '无';
  }

  const text = String(value);
  const flatList = flattenIndustryCategoryVoList(rows);
  const matched = flatList.find((item) => item.code === text || item.id === text || item.name === text);
  return matched?.name || text;
};
