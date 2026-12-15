export interface PortalNavItem {
  label: string;
  path: string;
  desc: string;
}

// 导航菜单项：首页、党建、交易中心在中间，系统公告、关于我们在右侧
export const PORTAL_NAV_ITEMS: PortalNavItem[] = [
  {
    label: '首页',
    path: '/portal/home',
    desc: '山西数据交易中心首页'
  },
  {
    label: '党建',
    path: '/portal/party',
    desc: '党建模块'
  },
  {
    label: '交易中心',
    path: '/portal/trade',
    desc: '数据交易中心'
  },
  {
    label: '系统公告',
    path: '/portal/notice',
    desc: '系统公告'
  },
  {
    label: '关于我们',
    path: '/portal/about',
    desc: '关于我们'
  }
];

export const PORTAL_HOME_PATH = '/portal/home';

export interface PortalFooterLink {
  label: string;
  path: string;
}

export interface PortalFooterLinkColumn {
  title: string;
  links: PortalFooterLink[];
}

export interface PortalFooterContact {
  label: string;
  value: string;
}

export interface PortalFooterContactColumn {
  title: string;
  contacts: PortalFooterContact[];
}

// 底部左侧描述信息
export const PORTAL_FOOTER_DESC = '国家级数据要素流通基础设施，致力于构建 安全、高效、可信的数据要素流通生态，推动数 字经济高质量发展。';

// 底部链接栏目
export const PORTAL_FOOTER_LINK_COLUMNS: PortalFooterLinkColumn[] = [
  {
    title: '关于我们',
    links: [
      { label: '交易所介绍', path: '/portal/about' },
      { label: '组织架构', path: '/portal/about' },
      { label: '业务介绍', path: '/portal/about' }
    ]
  },
  {
    title: '服务中心',
    links: [
      { label: '数据交易', path: '/portal/trade' },
      { label: '合规服务', path: '/portal/service' },
      { label: '数据资产', path: '/portal/property' },
      { label: 'AI赋能', path: '/portal/ai' }
    ]
  },
  {
    title: '帮助中心',
    links: [
      { label: '新手引导', path: '/portal/guide' },
      { label: '常见问题', path: '/portal/faq' },
      { label: '交易规则', path: '/portal/rules' },
      { label: '意见反馈', path: '/portal/feedback' }
    ]
  }
];

// 底部联系方式栏目
export const PORTAL_FOOTER_CONTACT_COLUMN: PortalFooterContactColumn = {
  title: '联系方式',
  contacts: [
    { label: '联系电话', value: '0351-8687082' },
    { label: '电子邮箱', value: 'service@sxdataex.com' },
    { label: '地址', value: '山西省太原市杏花岭区三桥街道山西国际贸易中心B座26层' },
    { label: '邮编', value: '030006' }
  ]
};
