export interface CartItem {
  id: string | number;
  name: string;
  desc: string;
  cover: string;
  priceAmount: string | null;
  /** 计价单位（字典值） */
  pricingUnit?: string;
  checked: boolean;
  productId: string | number;
  /** 是否已收藏（行内按钮按此切换「移入收藏 / 取消收藏」） */
  isCollected?: boolean;
}

export interface CartGroup {
  id: string;
  vendor: string;
  items: CartItem[];
}

/** 产品图片 OSS 翻译项（@OssFileInfo） */
export interface CartListOssFile {
  ossId?: string | number;
  fileName?: string;
  fileUrl?: string;
}

// 购物车列表接口返回的商品项
export interface CartListProductItem {
  id: string | number;
  productId: string | number;
  productName: string;
  productDesc: string;
  /** 产品封面 / Logo */
  productLogo?: string;
  /** 产品图片列表（取首条 fileUrl 作为封面） */
  productImgOssIdList?: CartListOssFile[];
  price: number | string | null;
  /** 计价单位（字典值） */
  pricingUnit?: string;
  /** 是否已收藏 */
  isCollected?: boolean;
}

// 购物车列表接口返回的分组项
export interface CartListGroupItem {
  dataProvider: string;
  items: CartListProductItem[];
}
