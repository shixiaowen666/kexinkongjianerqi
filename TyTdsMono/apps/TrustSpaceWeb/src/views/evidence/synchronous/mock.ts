/*
 * 标题：      mock.ts
 * 功能：      存证同步与协同模拟数据
 * 说明：      独立提供存证同步列表临时数据，后续接入接口后删除
 * 当前版本：   1.0
 * 开发信息：   Created by anran 2026-08-03
 * 修改记录：
 * 修改人：        anran
 * 修改时间：      2026-08-03
 * 修改内容：      复制生命周期存证字段并补充同步目标及同步时间，共 15 条数据
 */

export interface SynchronousRecord {
  id: number;
  businessId: string;
  evidenceNo: string;
  relatedObject: string;
  objectType: string;
  sourceModule: string;
  evidenceType: string;
  operator: string;
  addressHash: string;
  validity: 'expired' | 'valid' | 'processing';
  status: 'completed' | 'processing' | 'failed';
  operationTime: string;
  uploadTime: string;
  syncTarget: string;
  syncTime: string;
}

export const syncStatusLabelMap: Record<SynchronousRecord['status'], string> = {
  completed: '已同步',
  processing: '待同步',
  failed: '同步失败'
};

export const syncStatusOptions = [
  { label: '全部', value: '' },
  { label: '已同步', value: 'completed' },
  { label: '待同步', value: 'processing' },
  { label: '同步失败', value: 'failed' }
];

export const evidenceTypeOptions = [
  { label: '全部', value: '' },
  { label: '登记存证', value: '登记存证' },
  { label: '审核存证', value: '审核存证' },
  { label: '公示存证', value: '公示存证' },
  { label: '合同存证', value: '合同存证' },
  { label: '交付存证', value: '交付存证' }
];

export const synchronousRows: SynchronousRecord[] = Array.from({ length: 15 }, (_, index) => {
  const row = index + 1;
  const evidenceTypes = ['登记存证', '审核存证', '公示存证', '合同存证', '交付存证'];
  const evidenceType = evidenceTypes[index % evidenceTypes.length];
  const status: SynchronousRecord['status'] = index % 11 === 1 ? 'processing' : index % 17 === 2 ? 'failed' : 'completed';
  const validity: SynchronousRecord['validity'] = index % 13 === 0 ? 'expired' : status === 'processing' ? 'processing' : 'valid';
  const date = `2026-05-${String((index % 28) + 1).padStart(2, '0')}`;
  const operationTime = `${date} 14:12:45`;
  const syncTime = status === 'processing' ? '' : operationTime;

  return {
    id: row,
    businessId: `WORK-20260720-P${String((index % 8) + 1).padStart(3, '0')}`,
    evidenceNo: `CZ1643454387f3769${String(row).padStart(3, '0')}`,
    relatedObject: ['全国企业工商数据集', '医疗机构基础信息数据', '订单-TRD20260613001', '合同-CNT20260608001', '气象数据服务包'][index % 5],
    objectType: ['数据产品', '数据资源', '交易订单', '合同'][index % 4],
    sourceModule: ['数据产品登记', '数据产品审核', '资源公示管理', '产品公示管理', '交易中心', '交付订单'][index % 6],
    evidenceType,
    operator: index % 4 === 0 ? '张三' : index % 4 === 1 ? '李四' : '系统',
    addressHash: `0d5b0499ea5acbfcf64516574a711d51c301${String(index).padStart(3, '0')}`,
    validity,
    status,
    operationTime,
    uploadTime: operationTime,
    syncTarget: ['数据平台', '数据资源目录', '交易中心'][index % 3],
    syncTime
  };
});
