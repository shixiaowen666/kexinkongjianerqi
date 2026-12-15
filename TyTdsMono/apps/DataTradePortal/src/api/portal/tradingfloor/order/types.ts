// 立即购买订单表单
export interface OrderForm {
  itemId?: string;
  agreement?: boolean;
  industryCatCode: string;
  usage: string;
  connectorIdentity: string;
}

export interface OrderInfoItem {
  label: string;
  value: string;
  icon: string;
}

export interface InfoItem {
  label: string;
  value: string;
  link?: string;
}

export interface ParamField {
  fieldNameEn: string;
  paramType: string;
  fieldType: string;
  fieldCnName: string;
  fieldDesc: string;
}

// 入参/出参 字段
export interface FieldConfig {
  fieldName: string;
  allowNull: string;
  example: string;
  securityRule: string;
  securityPolicy: string;
  sceneRule: string;
}

export interface ProductOrder {
  id: number;
  name: string;
  company: string;
  productType: string;
  orderInfo: OrderInfoItem[];
  basicInfo: InfoItem[][];
  inputFields: ParamField[];
  outputFields: ParamField[];
  fieldConfig: FieldConfig[];
  statements: InfoItem[][];
}
