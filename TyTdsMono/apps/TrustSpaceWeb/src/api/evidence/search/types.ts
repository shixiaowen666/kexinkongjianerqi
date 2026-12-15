/** 存证检索操作响应。 */
export interface EvDepositSearchActionResult {
  /** 消息状态码。 */
  code?: number;
  /** 消息内容。 */
  msg?: string;
  /** 操作是否成功。 */
  data?: boolean;
}
