/**
 * 标题：         sellerDataProductDeclareTemplates.ts
 * 功能：         卖方数据产品声明类附件 public 静态模板路径与下载
 * 说明：         使用 templates 下 ASCII 文件名，避免中文路径在部署环境命中 SPA 返回空白文件
 * 当前版本：     1.0
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-15
 */
import { downloadPublicStaticFile } from '@/utils/downloadPublicStaticFile';

/** public/templates 下静态声明模板配置 */
export const SELLER_DATA_PRODUCT_DECLARE_TEMPLATES = {
  compliance: {
    assetPath: 'templates/seller-data-product-compliance-declaration-template.docx',
    downloadFileName: '\u5408\u6cd5\u5408\u89c4\u58f0\u660e\uff08\u6a21\u677f\uff09.docx'
  },
  dataSource: {
    assetPath: 'templates/seller-data-product-data-source-declaration-template.docx',
    downloadFileName: '\u6570\u636e\u6765\u6e90\u58f0\u660e\uff08\u6a21\u677f\uff09.docx'
  }
} as const;

export type SellerDataProductDeclareTemplateKey = keyof typeof SELLER_DATA_PRODUCT_DECLARE_TEMPLATES;

/**
 * 下载卖方数据产品声明静态模板
 * @param key 模板类型
 */
export async function downloadSellerDataProductDeclareTemplate(key: SellerDataProductDeclareTemplateKey): Promise<void> {
  const item = SELLER_DATA_PRODUCT_DECLARE_TEMPLATES[key];
  await downloadPublicStaticFile(item.assetPath, item.downloadFileName);
}