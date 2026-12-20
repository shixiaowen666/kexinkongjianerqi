<!--
  标题：      index.vue
  功能：      数据产权证书扫码核验页（无 Layout 独立单页，免登录）
  说明：      数据产权证书二维码扫码直达页面；通过路由 query 传参（certificateNo/sign）；
              免鉴权白名单路由（见 permission.ts whiteList）；移动端 H5 优先适配；
              进入页面将浏览器标题置为「山西数据交易中心」。
              页面结构：证书 PDF → 登记详情模块卡（连接线衔接），
              参考 TrustSpaceWeb 资源/产品证书核验页（resources.vue / product.vue）结构，仅字段口径不同；
              证书 PDF 走免鉴权公共下载接口 GET /data-trade/public/propertyCertificate/download/{certificateNo}，
              由 CertPdfView 按地址直接拉取二进制渲染
  当前版本：  1.4
  创建人：    沈鑫
  创建信息：  Created on 2026-11-09
  修改记录：
  修改人：        沈鑫
    -  2026-11-09：创建数据产权证书扫码核验单页；参考设计稿与 TrustSpaceWeb 资源/产品证书核验页：
              页面顶部至证书卡片一半高度铺蓝色渐变 linear-gradient(104deg, #63B9FF 6.16%, #177FFF 93.07%)；
              顶部内嵌证书 PDF（CertPdfView，按 ossId 拼网关相对路径走 Vite 代理规避 CORS）、
              模块卡布局（数据基本信息/数据产权权利信息/其他信息）、模块间使用 connection.png 连接线、标题配 title.png 图标；
              页面 max-width 480px 居中兜底，底部适配刘海屏安全区；
              字段映射对齐扫码查询接口 /public/propertyCertificate/queryByNo 的 PropertyCertificateQueryVo
              （字典字段后端已转中文）；接收参数统一为 certificateNo；
              证书 PDF 改为按 propertyTransId 拉取：对齐证书详情页 certificateDetail.vue，
              调 createCertificatePdfObjectUrl 获取 Blob objectURL 传给 CertPdfView，移除 ossId 拼路径兜底，
              并在重新查询/组件卸载时 revokeObjectURL
    -  2026-11-09：时域范围/证书期限改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），rows 新增 range 渲染分支
    -  2026-11-11：证书 PDF 预览由需鉴权的 POST /certificate/download（propertyTransId）改为免鉴权公共接口
              GET /data-trade/public/propertyCertificate/download/{certificateNo}（走 buildPropertyCertificateDownloadUrl），
              直接以地址交给 CertPdfView 拉取，移除 Blob objectURL 生成与 revoke 逻辑
    -  2026-11-24：登记状态改用字典 certificate_status 渲染（dict-tag，按 certificateStatus 码值），DetailRow 新增 dictTag 渲染分支
-->
<template>
  <div class="cert-verify-page" v-loading="loading">
    <main class="verify-body">
      <!-- 核验失败 / 参数缺失提示 -->
      <template v-if="errorMsg">
        <div class="result-card error-card">
          <div class="result-icon">✕</div>
          <div class="result-text">{{ errorMsg }}</div>
        </div>
      </template>

      <!-- 核验成功：证书 PDF + 登记详情 -->
      <template v-else>
        <!-- 证书 PDF：内嵌渲染；数据源为免鉴权公共下载接口地址（按 certificateNo 拼接） -->
        <div class="cert-pdf-card">
          <CertPdfView :file-url="certPdfUrl" />
        </div>

        <!-- 详情模块卡：模块间用连接线图片衔接 -->
        <template v-for="(mod, index) in detailModules" :key="mod.title">
          <section class="module-card">
            <div class="module-title">
              <img class="module-title-icon" :src="titleIcon" alt="" />
              <span>{{ mod.title }}</span>
            </div>
            <div class="info-row" v-for="row in mod.rows" :key="row.label">
              <span class="info-label">{{ row.label }}</span>
              <!-- 时域范围/证书期限等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
              <span v-if="row.range" class="info-value">
                <TimeRangeText :start="row.range.start" :end="row.range.end" placeholder="无" />
              </span>
              <!-- 登记状态等状态字段：按码值走 dict-tag 字典标签 -->
              <span v-else-if="row.dictTag" class="info-value">
                <dict-tag v-if="row.dictTag.value" :options="row.dictTag.options" :value="row.dictTag.value" />
                <span v-else>无</span>
              </span>
              <span v-else class="info-value">{{ row.value || '无' }}</span>
            </div>
          </section>
          <!-- 非最后一个模块才展示连接线；样式对齐 TrustSpaceWeb 证书核验页：左右各一条，贴合卡片边界 -->
          <div v-if="index < detailModules.length - 1" class="module-connector" aria-hidden="true">
            <img class="connector-icon left" :src="connectionIcon" alt="" />
            <img class="connector-icon right" :src="connectionIcon" alt="" />
          </div>
        </template>
      </template>
    </main>

    <footer class="verify-footer">本证书信息由太原可信数据空间平台提供</footer>
  </div>
</template>

<script lang="ts" setup name="PropertyCertificateVerify">
/**
 * 数据产权证书扫码核验单页（免登录）
 * 关键状态：loading 加载态；errorMsg 核验失败信息；detail 证书核验详情
 * 数据源：GET /data-trade/public/propertyCertificate/queryByNo/{certificateNo}
 *        （PropertyCertificateQueryVo，字典已由后端转中文）
 * 二维码链接约定：/propertyCertificateVerify?certificateNo=xxx&sign=xxx
 *   - certificateNo：证书编号；sign：防伪签名（TODO 与后端约定算法）
 */
import { reactive, ref, computed, getCurrentInstance, onMounted, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute } from 'vue-router';
import CertPdfView from './components/CertPdfView.vue';
import titleIcon from '@/assets/images/certificateVerify/title.png';
import connectionIcon from '@/assets/images/certificateVerify/connection.png';
import { buildPropertyCertificateDownloadUrl, queryPropertyCertificateByNo } from '@/api/dataProperty/certificate';
import type { PropertyCertificateQueryResult, PropertyCertificateQueryVo } from '@/api/dataProperty/certificate';
import { TimeRangeText } from '@trustspace/components';

const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 字典：证书状态（certificate_status），登记状态标签回显 */
const { certificate_status } = toRefs<any>(proxy?.useDict('certificate_status'));

const loading = ref(false);
const errorMsg = ref('');
// 证书核验详情：字段名直接对齐 PropertyCertificateQueryVo，接口返回后直接 Object.assign 即可
const detail = reactive<Partial<PropertyCertificateQueryVo>>({});

// 时域范围：时域开始时间-结束时间（任一侧为空则原样展示，都不为空才拼区间）
const timeDomain = computed(() => {
  if (detail.timeDomainStart && detail.timeDomainEnd) return `${detail.timeDomainStart}-${detail.timeDomainEnd}`;
  return detail.timeDomainStart || detail.timeDomainEnd || '';
});

// 证书期限：证书期限开始 至 证书期限结束（任一侧为空则原样展示，都不为空才拼区间）
const certPeriod = computed(() => {
  if (detail.certStartTime && detail.certEndTime) return `${detail.certStartTime} 至 ${detail.certEndTime}`;
  return detail.certStartTime || detail.certEndTime || '';
});

// 证书 PDF 预览地址：走免鉴权公共下载接口
// GET /data-trade/public/propertyCertificate/download/{certificateNo}
// （优先用查询接口返回的证书编号，兜底路由 query 参数；地址为空时 CertPdfView 展示「暂无证书文件」，
//   文件拉取与解析统一由 CertPdfView 内部处理，失败时组件内展示错误文案）
const certPdfUrl = computed(() => {
  const no = detail.propertyTransId || (route.query.propertyTransId as string) || '';
  return buildPropertyCertificateDownloadUrl(no);
});

/** 模块行：range 命中时由公共组件 TimeRangeText 渲染；dictTag 命中时由 DictTag 按码值渲染状态标签 */
interface DetailRow {
  label: string;
  value?: string;
  range?: { start: string; end: string };
  dictTag?: { options: any[]; value: string };
}

// 详情模块：title → 模块卡标题；rows → 模块内 label/value 行（range 命中时由 TimeRangeText 渲染），字段口径对齐设计稿与 PropertyCertificateQueryVo
const detailModules = computed<{ title: string; rows: DetailRow[] }[]>(() => [
  {
    title: '数据基本信息',
    rows: [
      { label: '数据名称', value: detail.dataName },
      { label: '行业分类', value: detail.industryName },
      { label: '数据来源', value: detail.dataSourceName },
      { label: '地域范围', value: detail.geographicalScope },
      { label: '时域范围', value: timeDomain.value, range: { start: detail.timeDomainStart ?? '', end: detail.timeDomainEnd ?? '' } },
      { label: '更新频率', value: detail.updateFrequencyName },
      { label: '数据量', value: detail.dataVolumeText },
      { label: '数据形态', value: detail.dataFormat }
    ]
  },
  {
    title: '数据产权权利信息',
    rows: [
      { label: '数据产权持有主体', value: detail.applicantName },
      { label: '登记类型', value: detail.registrationTypeName }
    ]
  },
  {
    title: '其他信息',
    rows: [
      { label: '登记状态', dictTag: { options: certificate_status.value || [], value: String(detail.certificateStatus ?? '') } },
      { label: '证书期限', value: certPeriod.value, range: { start: detail.certStartTime ?? '', end: detail.certEndTime ?? '' } },
      { label: '证书编号', value: detail.certificateNo },
      { label: '证书hash', value: detail.chainHash }
    ]
  }
]);

/**
 * 执行核验：按证书编号请求扫码查询接口
 * 关键逻辑：证书编号缺失直接提示；接口失败视为证书无效（不区分网络错误与证书不存在）
 */
const doVerify = async () => {
  const certificateNo = route.query.certificateNo as string;
  if (!certificateNo) {
    errorMsg.value = '核验参数缺失，请通过证书二维码进入本页面';
    return;
  }
  // TODO(沈鑫)：如需防伪签名，待与后端约定 sign 参数后在此随请求携带
  loading.value = true;
  try {
    // request 响应拦截器返回的是响应体（RPropertyCertificateQueryVo），与 AxiosResponse 类型不符，此处收窄
    const res = (await queryPropertyCertificateByNo(certificateNo)) as unknown as PropertyCertificateQueryResult;
    Object.assign(detail, res.data || {});
    // 证书 PDF 无需再手动拉取：certPdfUrl 为 computed，detail 更新后自动按证书编号生成公共下载地址
  } catch (err: any) {
    errorMsg.value = err?.message && typeof err.message === 'string' ? err.message : '证书查询失败，请确认二维码是否有效';
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  // 扫码直达页无平台头部，浏览器标题承载平台标识
  document.title = '山西数据交易中心';
  doVerify();
});
</script>

<style lang="scss" scoped>
/* 扫码页面向移动端优先适配：单列、留白、大字号；限制最大宽度，PC/平板打开时居中呈现 */
.cert-verify-page {
  position: relative;
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f7f8fa;
  font-size: 14px;

  /* 顶部蓝色渐变：覆盖页面顶部至证书卡片一半高度
     高度推算：卡片宽 W = min(100vw, 480px) - 24（body 左右 padding）；
     卡片高 = (W - 20) * 297/210 + 20（卡片自身上下 padding 10px，画布按 A4 比例）；
     渐变高 = body 顶部 padding 12px + 卡片高一半 = 0.7071 * min(100vw, 480px) - 9.1px */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: calc(min(100vw, 480px) * 0.7071 - 9.1px);
    background: linear-gradient(104deg, #63b9ff 6.16%, #177fff 93.07%);
  }
}

.verify-body {
  position: relative;
  z-index: 1;
  flex: 1;
  padding: 12px 12px 16px;
}

/* 证书 PDF 卡片 */
.cert-pdf-card {
  padding: 10px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  margin-bottom: 16px;
}

/* 核验失败提示卡片：居中展示失败图标与文案 */
.result-card {
  margin-top: 40px;
  padding: 32px 20px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  text-align: center;

  .result-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    margin: 0 auto 14px;
    border-radius: 50%;
    font-size: 26px;
    color: #fff;
    background: #ff4d4f;
  }

  .result-text {
    font-size: 14px;
    color: #666;
    line-height: 22px;
  }
}

/* 详情模块卡 */
.module-card {
  padding: 14px 16px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);

  .module-title {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
    font-size: 15px;
    font-weight: 600;
    color: #333;

    .module-title-icon {
      width: 16px;
      height: 16px;
    }
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 7px 0;
    line-height: 20px;

    .info-label {
      flex-shrink: 0;
      color: #666;
    }

    .info-value {
      flex: 1;
      text-align: right;
      color: #333;
      word-break: break-all;
    }
  }
}

/* 模块间连接线：对齐 TrustSpaceWeb 证书核验页（蓝湖 12×64），左右各一条，负 margin 贴合上下卡片 */
.module-connector {
  position: relative;
  width: 100%;
  height: 32px;
  margin: -12px 0;
  z-index: 2;
  pointer-events: none;

  .connector-icon {
    position: absolute;
    top: 0px;
    width: 6px;
    height: 32px;
  }

  .connector-icon.left {
    left: 15px;
  }

  .connector-icon.right {
    right: 15px;
  }
}

/* 底部适配刘海屏安全区，避免贴边 */
.verify-footer {
  padding: 16px;
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
  text-align: center;
  font-size: 12px;
  color: #b0b7c3;
}
</style>
