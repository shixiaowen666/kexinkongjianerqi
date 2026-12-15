export interface TableRow {
  id: number;
  userName: string;
  nickName: string;
  isMain: boolean;
  phone: string;
  email: string;
  createTime: string;
}

export interface QueryParam {
  nickName: string;
  userName: string;
  pageNum: number;
  pageSize: number;
}

export interface AddForm {
  captcha: string;
  password: string;
  confirmPassword: string;
  phone: string;
  email: string;
  nickName: string;
  userName: string;
}
