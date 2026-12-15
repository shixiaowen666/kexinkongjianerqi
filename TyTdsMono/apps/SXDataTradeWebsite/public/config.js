/*
 * 运行时配置文件
 * -----------------------------------------------------------
 * 作用：
 *   - 生产环境部署后需要变更外链地址（如交易中心端口）时，
 *     直接修改本文件即可，无需重新打包前端。
 *   - 该文件会在页面加载时通过 <script> 标签同步加载，
 *     并挂到 window.__APP_CONFIG__ 上供业务代码读取。
 * -----------------------------------------------------------
 * 跳转规则（依次判断）：
 *   1. 若 hostname 命中 hostMap，直接使用该 hostname 对应的完整跳转地址（优先级最高）
 *   2. 若 hostname 命中 localHosts（如本地开发），使用 fallbackUrl 完整地址
 *   3. 否则沿用当前官网 protocol + hostname，端口按 portMap 映射为交易中心端口，
 *      未命中则用 defaultPort
 *   4. 路径统一附加 path
 *
 *   例：
 *     官网 http://8.153.15.72:88        -> http://8.153.15.72:86/home
 *     官网 http://172.16.21.2:20088     -> http://172.16.21.2:20086/home
 *     官网 http://172.16.21.2:30088     -> http://172.16.21.2:30086/home
 *     官网 http://111.53.213.131:30088   -> http://111.53.213.131:30086/home
 *     官网 http://localhost:5177        -> fallbackUrl（默认外网地址）
 *     官网 http://new.sxdataex.com:8088 -> http://tds.sxdataex.com:8088/（命中 hostMap）
 * -----------------------------------------------------------
 * 字段说明：
 *   tradeCenter.portMap       当前官网端口 -> 交易中心端口
 *   tradeCenter.defaultPort   端口未命中时的兜底
 *   tradeCenter.path          跳转路径
 *   tradeCenter.localHosts    本地开发 hostname 列表，命中后走 fallbackUrl
 *   tradeCenter.fallbackUrl   本地开发/异常场景兜底完整地址
 *   tradeCenter.hostMap       特定 hostname -> 完整跳转地址（优先级最高）
 * -----------------------------------------------------------
 * 修改历史：
 *   - 2026-09-15：改为「同 host 换端口」策略
 *   - 2026-09-15：新增本地 host 白名单，本地开发直接跳外网交易中心
 *   - 2026-11-30：新增 hostMap，支持特定 hostname 跳到指定完整地址（new.sxdataex.com → http://tds.sxdataex.com:8088/）
 */
window.__APP_CONFIG__ = {
  tradeCenter: {
    portMap: {
      '88': '86',
      '20088': '20086',
      '30088': '30086'
    },
    defaultPort: '86',
    path: '/home',
    localHosts: ['localhost', '127.0.0.1'],
    fallbackUrl: 'http://8.153.15.72:86/home',
    // 特定 hostname -> 完整跳转地址（优先级最高）
    hostMap: {
      'new.sxdataex.com': 'http://tds.sxdataex.com:8088/'
    }
  }
};
