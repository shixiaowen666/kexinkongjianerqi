export interface PortalNavItem {
  label: string;
  path: string;
  desc: string;
}

export const PORTAL_NAV_ITEMS: PortalNavItem[] = [
  {
    label: '公示大厅',
    path: '/portal/publicHall',
    desc: '查看正在公示的数据产权登记信息，了解最新登记动态'
  },
  {
    label: '登记查询',
    path: '/portal/registrationQuery',
    desc: '按条件查询数据产权登记信息与办理进度'
  },
  {
    label: '证书检验',
    path: '/portal/certificateVerify',
    desc: '在线验证数据产权登记证书真伪与有效状态'
  },
  {
    label: '我的异议',
    path: '/portal/myDispute',
    desc: '提交、查看与管理您发起的产权登记异议'
  },
  {
    label: '帮助中心',
    path: '/portal/helpCenter',
    desc: '查阅操作指南、常见问题与政策说明文档'
  }
];

export const PORTAL_HOME_PATH = '/portal/home';

/** 后台数据产权登记页 */
export const DATA_PROPERTY_REGISTRATION_PATH = '/dataProperty-registration';

export interface PortalFooterLink {
  label: string;
  path: string;
}

export interface PortalFooterLinkColumn {
  title: string;
  links: PortalFooterLink[];
}

export const PORTAL_FOOTER_INFO = {
  title: '数据产权登记系统',
  phone: '400-123-4567',
  email: 'support@epdata.gov.cn',
  address: '北京市海淀区中关村大街1号'
};

export const PORTAL_FOOTER_COPYRIGHT = {
  left: '© 2023 数据产权登记测评平台. 北京市部门门户',
  right: '京ICP备2023000XXX号 技术支持：数据资源服务中心'
};

export const PORTAL_FOOTER_LINK_COLUMNS: PortalFooterLinkColumn[] = [
  {
    title: '平台服务',
    links: [
      { label: '公示大厅', path: '/portal/publicHall' },
      { label: '产权登记', path: DATA_PROPERTY_REGISTRATION_PATH },
      { label: '登记查询', path: '/portal/registrationQuery' },
      { label: '证书核验', path: '/portal/certificateVerify' }
    ]
  },
  {
    title: '帮助与支持',
    links: [
      { label: '帮助中心', path: '/portal/helpCenter' },
      { label: '隐私政策', path: '/portal/helpCenter?module=privacy' },
      { label: '用户协议', path: '/portal/helpCenter?module=agreement' }
    ]
  }
];
