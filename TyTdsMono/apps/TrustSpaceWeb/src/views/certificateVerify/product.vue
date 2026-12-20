<!--
  标题：      product.vue
  功能：      数据产品证书核验页（无 Layout 独立单页，免登录）
  说明：      产品证书二维码扫码直达页面；通过路由 query 传参（id/certificateNo/sign）；
              免鉴权白名单路由（见 permission.ts whiteList）；移动端 H5 优先适配；进入页面将浏览器标题置为「山西数据交易中心」。
              页面结构：证书 PDF → 登记详情模块卡（连接线衔接），
              与资源证书核验页（resources.vue）结构保持一致，仅字段口径不同
  当前版本：  1.5
  创建人：    沈鑫
  创建信息：  Created on 2026-11-06
  修改记录：
  修改人：        沈鑫
    -  2026-11-06：创建产品证书核验单页；改为无 Layout 独立单页形态；按 UI 稿重构页面：
              顶部内嵌证书 PDF、模块卡布局（基本信息/持权信息/其他信息）、模块间使用 connection.png 连接线、标题配 title.png 图标；
              连接线样式对齐小程序 CardConnector（左右各一条、负 margin 贴合卡片边界）；
              页面增加 max-width 480px 居中兜底，底部适配刘海屏安全区；bg.png 修正为「登记详情」标题区背景（浅灰圆角面板，按 715:147 宽高比自适应）；标题区叠加 bg1.png 白色卡片层；
              字段映射对齐扫码查询接口 /public/certificate/product/queryByNo 的 ProductCertificateQueryVo（基本信息按 VO 全量字段重组）；
              接收参数统一为 certificateNo；对接产品证书扫码查询接口并填充详情数据；证书 PDF 改用返回的 certificateOssFileFileUrl 预览地址渲染；预览地址改为按 ossId 拼网关相对路径（开发环境走 Vite 代理，规避 CORS）；
              详情字段按设计稿调整：基本信息改用「数据产品名称/数据产品标识码」等口径并补充数据资源标识码行，
              新增「数据产品声明信息」模块（数据样例/合法合规声明/数据来源声明/安全分级分类/评估报告，展示附件文件名）；
              取消页面顶部平台标识头部，浏览器标题改为「山西数据交易中心」；
              页面顶部至证书卡片一半高度铺蓝色渐变背景 linear-gradient(104deg, #63B9FF 6.16%, #177FFF 93.07%)；
              补充核验失败提示卡片（result-card/error-card）样式，原先模板引用但样式缺失
  修改人：        沈鑫
    -  2026-11-09：证书期限改用公共组件 TimeRangeText 统一展示（YYYY-MM-DD ~ YYYY-MM-DD，带时分秒 hover 显示完整时间）
    -  2026-12-11：声明类附件字段改为 List 数组结构（dataSampleFileList 等），fileNameOf 适配数组并取多个文件名顿号拼接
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
        <!-- 证书 PDF：内嵌渲染；数据源为证书 OSS 预览地址（相对路径走代理，规避跨域） -->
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
              <span class="info-value">
                <!-- 时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                <TimeRangeText v-if="row.range" :start="row.range.start" :end="row.range.end" placeholder="无" />
                <template v-else>{{ row.value || '无' }}</template>
              </span>
            </div>
          </section>
          <!-- 非最后一个模块才展示连接线；样式对齐小程序 CardConnector：左右各一条，贴合卡片边界 -->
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

<script lang="ts" setup name="ProductCertificateVerify">
/**
 * 产品证书扫码核验单页（免登录）
 * 关键状态：loading 加载态；errorMsg 核验失败信息；detail 证书核验详情
 * 数据源：GET /public/certificate/product/queryByNo/{certificateNo}（ProductCertificateQueryVo，字典已转中文）
 * 二维码链接约定：/certificateProduct?certificateNo=xxx&sign=xxx
 *   - certificateNo：证书编号；sign：防伪签名（TODO 与后端约定算法）
 */
import { reactive, ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import CertPdfView from './components/CertPdfView.vue';
import { TimeRangeText } from '@trustspace/components';
import titleIcon from '@/assets/certificateVerify/title.png';
import connectionIcon from '@/assets/certificateVerify/connection.png';
import { queryProductCertificateByNo } from '@/api/certificateVerify';
import type { OssFileVo, ProductCertificateQueryVo } from '@/api/certificateVerify';

const route = useRoute();

const loading = ref(false);
const errorMsg = ref('');
// 证书核验详情：字段名直接对齐 ProductCertificateQueryVo，接口返回后直接 Object.assign 即可
const detail = reactive<Partial<ProductCertificateQueryVo>>({});

// 列表类字段展示为顿号拼接文本（如关联资源）
const joinList = (value: unknown): string => (Array.isArray(value) ? value.filter(Boolean).join('、') : ((value as string) ?? ''));

// 证书期限改由 TimeRangeText 渲染（start=颁证日期，end=有效期至，任一侧为空只展示有值一侧）

/** 详情行类型：value 为普通文本；range 命中时由 TimeRangeText 渲染时间范围 */
interface DetailRow {
  label: string;
  value?: string;
  /** 时间范围展示：由公共组件 TimeRangeText 渲染 */
  range?: { start: string; end: string };
}

// 关联数据资源：优先展示资源名称列表，接口未返回名称时退回标识码列表
const relatedResources = computed(() => joinList(detail.relatedResourceNames) || joinList(detail.relatedResourceNos));

// 声明类附件：接口返回 OssFileVo 数组（文件名可能有多个），取全部文件名顿号拼接展示
const fileNameOf = (files?: OssFileVo[] | null): string =>
  (files || [])
    .filter(Boolean)
    .map((file) => file.fileName)
    .filter(Boolean)
    .join('、');

// 证书 PDF 预览地址：优先按 ossId 拼本站网关相对路径（开发环境经 Vite 代理转发，规避跨域）；
// 未返回 ossId 时退回接口给的绝对预览地址
const certPdfUrl = computed(() => {
  if (detail.certificateOssFile) {
    return `${import.meta.env.VITE_APP_BASE_API}/resource/oss/preview/${detail.certificateOssFile}`;
  }
  return detail.certificateOssFileFileUrl || '';
});

// 详情模块：title → 模块卡标题；rows → 模块内 label/value 行，字段口径对齐设计稿与 ProductCertificateQueryVo
const detailModules = computed<{ title: string; rows: DetailRow[] }[]>(() => [
  {
    title: '数据产品基本信息',
    rows: [
      { label: '数据产品名称', value: detail.productName },
      { label: '数据产品标识码', value: detail.productNo },
      { label: '产品描述', value: detail.description },
      { label: '数据规模', value: detail.dataScale },
      { label: '更新频率', value: detail.updateFreq },
      { label: '关联数据资源', value: relatedResources.value },
      { label: '数据资源标识码', value: joinList(detail.relatedResourceNos) },
      { label: '数据主体', value: detail.dataSubject },
      { label: '地域分类', value: detail.productRegion },
      { label: '行业分类', value: detail.industryName },
      { label: '产品类型', value: detail.productType },
      { label: '使用限制', value: detail.limitations },
      { label: '是否涉及个人信息', value: detail.containPersonalInfo }
    ]
  },
  {
    title: '数据产品持权信息',
    rows: [
      { label: '数据产品持有主体', value: detail.providerName },
      { label: '持有方标识码', value: detail.holderCode }
    ]
  },
  {
    title: '数据产品声明信息',
    rows: [
      { label: '数据样例', value: fileNameOf(detail.dataSampleFileList) },
      { label: '合法合规声明', value: fileNameOf(detail.complianceFileList) },
      { label: '数据来源声明', value: fileNameOf(detail.dataSourceStatementFileList) },
      { label: '安全分级分类', value: fileNameOf(detail.safeLevelFileList) },
      { label: '数据质量、产品价值评估报告', value: fileNameOf(detail.evaluationReportFileList) }
    ]
  },
  {
    title: '其他信息',
    rows: [
      { label: '登记状态', value: detail.registerStatusName },
      // 证书期限：颁证日期 ~ 有效期至
      { label: '证书期限', range: { start: detail.issueTime ?? '', end: detail.expireDate ?? '' } },
      { label: '证书编号', value: detail.certificateNo },
      { label: '证书哈希', value: detail.chainHash }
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
    const res = await queryProductCertificateByNo(certificateNo);
    Object.assign(detail, res.data || {});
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

/* 模块间连接线：对齐小程序 CardConnector（蓝湖 12×64），左右各一条，负 margin 贴合上下卡片 */
/* 小程序 750rpx ≈ 375px 视口，尺寸按 1rpx ≈ 0.5px 换算 */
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
