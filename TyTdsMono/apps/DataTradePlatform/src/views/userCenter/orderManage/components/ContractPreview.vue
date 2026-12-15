<!--
  标题：      ContractPreview.vue
  功能：      数字产品交易合同预览详情页
  说明：      返回按钮、左右分栏（基本信息+签署记录）、合同正文预览区块
  当前版本：   1.1
  开发信息：   Created by 李杰 2026-06-11
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：有效期改用公共组件 TimeRangeText 统一展示；mock 数据 validPeriod 拆分为 validStartTime/validEndTime
-->
<template>
  <div class="contract-preview-page p-4">
    <!-- 返回头部 -->
    <div class="back-header mb-4">
      <el-button text @click="$emit('back')">
        <el-icon size="16"><ArrowLeft /></el-icon>
        <span class="page-title">2026年度数字产品交易合同</span>
      </el-button>
    </div>

    <!-- 顶部双栏卡片：基本信息 + 签署记录 -->
    <div class="top-row d-flex gap-4">
      <!-- 左侧基本信息 -->
      <el-card class="info-card flex-1" shadow="never">
        <template #header>
          <span class="card-head">基本信息</span>
        </template>
        <el-descriptions :column="4" border>
          <el-descriptions-item label="合同编号">{{ contractInfo.contractNo }}</el-descriptions-item>
          <el-descriptions-item label="合同类型">{{ contractInfo.contractType }}</el-descriptions-item>
          <el-descriptions-item label="产品名称">{{ contractInfo.productName }}</el-descriptions-item>
          <el-descriptions-item label="产品标识">{{ contractInfo.productId }}</el-descriptions-item>

          <el-descriptions-item label="提供方">{{ contractInfo.seller }}</el-descriptions-item>
          <el-descriptions-item label="合同金额">
            <span class="price-text">{{ contractInfo.amount }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="签订时间">{{ contractInfo.signTime }}</el-descriptions-item>
          <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
          <el-descriptions-item label="有效期">
            <TimeRangeText :start="contractInfo.validStartTime" :end="contractInfo.validEndTime" placeholder="无" />
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 右侧签署记录 -->
      <el-card class="sign-card flex-shrink-0" style="width: 260px" shadow="never">
        <template #header>
          <span class="card-head">签署记录</span>
        </template>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="卖方（供方）">
            <el-tag effect="light" color="#ffe6cc" text-color="#e67e22">{{ signRecord.sellerStatus }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="买方（需方）">
            <el-tag effect="light" color="#ffe6cc" text-color="#e67e22">{{ signRecord.buyerStatus }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>
    </div>

    <!-- 合同正文预览 -->
    <el-card class="content-card mt-4" shadow="never">
      <template #header>
        <span class="card-head">合同正文预览</span>
      </template>
      <div class="divider-line"></div>
      <div class="contract-content">
        <h3 class="article-title">第一条 定义与解释</h3>
        <p class="para">1.1 “数据产品”是指卖方开发并合法拥有的、通过API、数据包等形式提供给买方使用的数据集合及相关服务，具体详见附件一。</p>
        <p class="para">1.2 “服务期限”自合同生效之日起至2027年5月27日止。</p>

        <h3 class="article-title mt-5">第二条 数据交付与验收</h3>
        <p class="para">2.1 卖方应在合同生效后3个工作日内开通数据访问权限，并提供接口文档及测试凭证。</p>
        <p class="para">2.2 买方应在收到交付通知后5个工作日内完成验收，逾期视为验收合格。</p>

        <h3 class="article-title mt-5">第三条 价款及支付</h3>
        <p class="para">3.1 本合同总价款为人民币 ¥128,000.00（大写：壹拾贰万捌仟元整）。</p>
        <p class="para">3.2 支付方式：合同签署后买方预付50%，服务期满3个月后支付剩余50%。</p>

        <h3 class="article-title mt-5">第四条 数据安全与合规</h3>
        <p class="para">4.1 双方承诺遵守《数据安全法》《个人信息保护法》等相关法律法规。</p>
      </div>
    </el-card>
  </div>
</template>

<script lang="ts" setup name="ContractPreview">
import { reactive } from 'vue';
import { ArrowLeft } from '@element-plus/icons-vue';
import { TimeRangeText } from '@trustspace/components';

// 基本信息数据
const contractInfo = reactive({
  contractNo: 'HT-2026-052801',
  contractType: '线下合同',
  productName: '产品名称产品名称',
  productId: '643454387f3769064a06100J7372Ehp7',
  seller: 'XXXX科技有限公司',
  amount: '¥1,280,00.00',
  signTime: '2026-05-29',
  // 有效期拆为起止两个字段，供 TimeRangeText 渲染（原为 mock 拼接字符串 '2026-06-01 至 2027-05-31'）
  validStartTime: '2026-06-01',
  validEndTime: '2027-05-31'
});

// 签署记录
const signRecord = reactive({
  sellerStatus: '卖方待签署',
  buyerStatus: '买方待签署'
});
</script>

<style lang="scss" scoped>
.contract-preview-page {
  padding: 16px;
  background: #fff;
  min-height: 100vh;
  box-sizing: border-box;
}
.mb-4 {
  margin-bottom: 16px;
}
.mt-4 {
  margin-top: 16px;
}
.mt-5 {
  margin-top: 20px;
}
.gap-4 {
  gap: 16px;
}
.d-flex {
  display: flex;
}
.flex-1 {
  flex: 1;
}
.flex-shrink-0 {
  flex-shrink: 0;
}

.back-header {
  display: flex;
  align-items: center;
  .page-title {
    font-weight: normal;
    font-size: 18px;
    color: #333333;
    line-height: 23px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }
}

.info-card,
.sign-card,
.content-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  :deep(.el-card__header) {
    padding: 12px 16px;
    border-bottom: 1px solid #e5e7eb;
  }
  :deep(.el-card__body) {
    padding: 16px;
  }
}
.card-head {
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
}

.price-text {
  color: #f56c6c;
  font-weight: 600;
}

.divider-line {
  border-bottom: 1px dashed #cdd0d6;
  margin-bottom: 24px;
}

.contract-content {
  padding: 0 12px;
}
.article-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a365d;
  margin: 0 0 12px 0;
}
.para {
  font-size: 15px;
  line-height: 1.8;
  color: #333;
  margin: 0 0 10px 0;
  text-align: justify;
}

:deep(.el-descriptions__label) {
  background: #f8f9fa;
  font-weight: 500;
  white-space: nowrap;
}
</style>
