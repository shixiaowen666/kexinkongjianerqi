import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { AreaTreeNode, AreaTreeResult } from './types';

export type { AreaTreeNode };

/**
 * 一次性获取完整的省市区树
 * GET /system/area/tree
 */
export const getAreaTree = (): AxiosPromise<AreaTreeNode[]> => {
  return request({
    url: '/system/system/area/tree',
    method: 'get'
  });
};

const toNodes = (list: unknown): AreaTreeNode[] => {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const node = item as Record<string, unknown>;
      const children = node.children ?? node.childList;
      const value = node.value ?? node.code ?? node.id;
      const label = node.label ?? node.name;
      if (value === undefined || value === null || label === undefined || label === null) return null;
      const normalized: AreaTreeNode = {
        value: String(value),
        label: String(label)
      };
      const childNodes = toNodes(children);
      if (childNodes.length) normalized.children = childNodes;
      return normalized;
    })
    .filter((item): item is AreaTreeNode => item !== null);
};

/** 仅缓存成功结果；失败不写入，避免一次报错后永远不再请求 */
let areaTreeCache: AreaTreeNode[] | null = null;
/** 进行中的请求，并发调用共用同一次 */
let areaTreeTask: Promise<AreaTreeNode[]> | null = null;

/**
 * 加载省市区树，表单和详情共用。
 * 成功后复用内存结果；接口失败则丢弃，下次调用会重新请求。
 */
export const loadAreaTree = (): Promise<AreaTreeNode[]> => {
  if (areaTreeCache) {
    return Promise.resolve(areaTreeCache);
  }
  if (!areaTreeTask) {
    const task = getAreaTree()
      .then((res) => {
        const nodes = toNodes((res as unknown as AreaTreeResult).data);
        areaTreeCache = nodes;
        return nodes;
      })
      .finally(() => {
        if (areaTreeTask === task) {
          areaTreeTask = null;
        }
      });
    areaTreeTask = task;
  }
  return areaTreeTask;
};

const splitScope = (text: string) =>
  text
    .split(/[/／]/)
    .map((item) => item.trim())
    .filter(Boolean);

const isAreaCode = (value: string) => /^\d+$/.test(value);

const walk = (parts: string[], nodes: AreaTreeNode[], by: 'value' | 'label'): AreaTreeNode[] | null => {
  const path: AreaTreeNode[] = [];
  let level = nodes;
  for (const part of parts) {
    const node = level.find((item) => item[by] === part);
    if (!node) return null;
    path.push(node);
    level = node.children || [];
  }
  return path;
};

/** 按区划编码在整棵树里查找，返回从省到该节点的路径 */
const findPathByValue = (code: string, nodes: AreaTreeNode[], trail: AreaTreeNode[] = []): AreaTreeNode[] | null => {
  for (const node of nodes) {
    const next = [...trail, node];
    if (node.value === code) return next;
    if (node.children?.length) {
      const found = findPathByValue(code, node.children, next);
      if (found) return found;
    }
  }
  return null;
};

/**
 * 提交给后端的地域范围：只保留最后一级区划编码。
 * 例如「140000/140100/140105」或选中小店区时，都得到「140105」。
 */
export const toLeafAreaCode = (raw: string | undefined): string => {
  const parts = splitScope((raw ?? '').trim());
  return parts[parts.length - 1] ?? '';
};

/** 无分隔符时按名称前缀逐级匹配，如「山西省太原市小店区」 */
const walkByPrefix = (text: string, nodes: AreaTreeNode[]): AreaTreeNode[] | null => {
  if (!text) return [];
  const node = nodes.find((item) => text.startsWith(item.label));
  if (!node) return null;
  const rest = text.slice(node.label.length);
  if (!rest) return [node];
  if (!node.children?.length) return null;
  const childPath = walkByPrefix(rest, node.children);
  if (!childPath) return null;
  return [node, ...childPath];
};

/** 把已保存的地域范围还原为区划编码路径，兼容名称路径和编码路径 */
export const resolveAreaCodes = (raw: string | undefined, tree: AreaTreeNode[]): string[] => {
  const text = (raw ?? '').trim();
  if (!text || !tree.length) return [];

  const parts = splitScope(text);
  if (parts.length && parts.every(isAreaCode)) {
    const walked = walk(parts, tree, 'value');
    if (walked) return walked.map((item) => item.value);
    if (parts.length === 1) return findPathByValue(parts[0], tree)?.map((item) => item.value) ?? [];
    return [];
  }
  if (parts.length > 1) {
    return walk(parts, tree, 'label')?.map((item) => item.value) ?? [];
  }

  const compact = text.replace(/[\s,，、>\-—－]+/g, '');
  return walkByPrefix(compact, tree)?.map((item) => item.value) ?? walk([text], tree, 'label')?.map((item) => item.value) ?? [];
};

/**
 * 详情回显。
 * 编码路径译成名称；历史名称路径原样或按区划名称规范化；对不上时保留原文。
 */
export const formatAreaScope = (raw: string | undefined, tree: AreaTreeNode[] = []): string => {
  const text = (raw ?? '').trim();
  if (!text) return '';
  if (!tree.length) return text;

  const parts = splitScope(text);
  if (parts.length && parts.every(isAreaCode)) {
    const nodes = walk(parts, tree, 'value') ?? (parts.length === 1 ? findPathByValue(parts[0], tree) : null);
    return nodes ? nodes.map((item) => item.label).join('/') : text;
  }
  if (parts.length > 1) {
    const nodes = walk(parts, tree, 'label');
    return nodes ? nodes.map((item) => item.label).join('/') : text;
  }

  const compact = text.replace(/[\s,，、>\-—－]+/g, '');
  const prefixed = walkByPrefix(compact, tree);
  if (prefixed?.length) return prefixed.map((item) => item.label).join('/');
  const single = walk([text], tree, 'label');
  return single ? single.map((item) => item.label).join('/') : text;
};
