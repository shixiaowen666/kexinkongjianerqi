<!--
  标题：ElectronicContract.vue
  功能：数字产品电子合同预览+签署页面（复用ContractSign统一UI规范，无el-card/el-descriptions，全局统一蓝色竖线section标题、页面底色#f8f8fc、标准间距字体）
  说明：顶部左右分栏（基础信息+签署记录）、中间合同正文预览区块、下方买卖双方附件上传双栏、底部居中提交取消按钮；新增确认签署弹窗，点击去签章弹出
  当前版本：1.2
  开发信息：Created by 李杰 2026-06-23
  依赖模版：ContractSign.vue v1.1
  修改人：沈鑫
  修改记录：
    - 2026-06-23：新增合同正文预览模块，适配长文本合同条款、签章分割线样式，完全复用原有全局scss样式
    - 2026-06-23：新增确认签署弹窗Modal，绑定去签章点击事件，增加勾选校验、签署成功状态更新逻辑
    - 2026-11-09：有效期改用公共组件 TimeRangeText 统一展示；mock 数据 validPeriod 拆分为 validStartTime/validEndTime
-->
<template>
  <div class="detail-page-layout contract-sign-page">
    <div class="detail-page-body">
      <TradeAgreementDialog v-model="tradeAgreementVisible" />
      <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 handleBack） -->
      <BackBar title="2026年度数字产品交易合同" @click="handleBack" />

      <!-- 顶部左右分栏：基础信息 + 签署记录 -->
      <div class="top-flex-row">
        <!-- 左侧基础信息 -->
        <div class="info-wrap">
          <div class="section-title">基本信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">合同编号：</span>
                  <span class="info-value">{{ contractInfo.contractNo }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合同类型：</span>
                  <span class="info-value">{{ contractInfo.contractType }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">产品名称：</span>
                  <span class="info-value">{{ contractInfo.productName }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">产品标识：</span>
                  <span class="info-value">{{ contractInfo.productId }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">卖方：</span>
                  <span class="info-value">{{ contractInfo.seller }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合同金额：</span>
                  <span class="info-value price-red">{{ contractInfo.amount }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">签订时间：</span>
                  <span class="info-value">{{ contractInfo.signTime }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">有效期：</span>
                  <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                  <TimeRangeText class="info-value" :start="contractInfo.validStartTime" :end="contractInfo.validEndTime" placeholder="无" />
                </div>
                <div class="info-item"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧签署记录 -->
        <div class="sign-wrap">
          <div class="section-title">签署记录</div>
          <div class="detail-section sign-section">
            <div class="info-panel">
              <div class="info-row single-col-row">
                <div class="info-item full-col sign-line">
                  <span class="info-label">卖方（供方）：</span>
                  <el-tag effect="light" color="#d4edda" text-color="#28a745">{{ signRecord.sellerStatus }}</el-tag>
                  <span class="sign-time">{{ signRecord.sellerSignTime || '—' }}</span>
                </div>
              </div>
              <div class="info-row single-col-row">
                <div class="info-item full-col sign-line">
                  <span class="info-label">使用方（买方）：</span>
                  <el-tag effect="light" color="#ffe6cc" text-color="#e67e22">{{ signRecord.buyerStatus }}</el-tag>
                  <span class="sign-time">{{ signRecord.buyerSignTime || '—' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 新增：合同正文预览区块（截图核心区域） -->
      <div class="section-title">合同正文预览</div>
      <div class="detail-section contract-preview-block">
        <div class="contract-content">
          <!-- 合同标题 -->
          <h2 class="contract-main-title">2026年度数字产品交易合同</h2>

          <!-- 第一条 定义与解释 -->
          <div class="contract-chapter">
            <h3 class="chapter-title">第一条 定义与解释</h3>
            <div class="article-item">
              <p class="article-text">
                1.1 “数据产品”是指卖方开发并合法拥有的、通过API、数据包等形式提供给买方使用的数据集合及相关服务，具体详见附件一。
              </p>
            </div>
            <div class="article-item">
              <p class="article-text">1.2 “服务期限”自合同生效之日起至2027年5月27日止。</p>
            </div>
          </div>

          <!-- 第二条 数据交付与验收 -->
          <div class="contract-chapter">
            <h3 class="chapter-title">第二条 数据交付与验收</h3>
            <div class="article-item">
              <p class="article-text">2.1 卖方应在合同生效后3个工作日内开通数据访问权限，并提供接口文档及测试凭证。</p>
            </div>
            <div class="article-item">
              <p class="article-text">2.2 买方应在收到交付通知后5个工作日内完成验收，逾期视为验收合格。</p>
            </div>
          </div>

          <!-- 第三条 价款及支付 -->
          <div class="contract-chapter">
            <h3 class="chapter-title">第三条 价款及支付</h3>
            <div class="article-item">
              <p class="article-text">3.1 本合同总价款为人民币 ¥128,000.00 元（大写：壹拾贰万捌仟元整）。</p>
            </div>
            <div class="article-item">
              <p class="article-text">3.2 支付方式：合同签署后买方预付50%，服务期满3个月后支付剩余50%。</p>
            </div>
          </div>

          <!-- 第四条 数据安全与合规 -->
          <div class="contract-chapter">
            <h3 class="chapter-title">第四条 数据安全与合规</h3>
            <div class="article-item">
              <p class="article-text">4.1 双方承诺遵守《数据安全法》《个人信息保护法》等相关法律法规。</p>
            </div>
            <div class="article-item">
              <p class="article-text">4.2 买方不得将数据产品用于任何违法违规用途，不得转售或向第三方泄露原始数据。</p>
            </div>
          </div>

          <!-- 分割红线：双方签章分隔 -->
          <div class="sign-divider"></div>

          <!-- 底部买卖双方签章栏（双栏布局） -->
          <div class="sign-bottom-row">
            <!-- 卖方签章 -->
            <div class="sign-col">
              <div class="sign-col-header">供方（卖方）</div>
              <div class="sign-row">
                <span class="sign-label">公司名称：</span>
                <span class="sign-val">{{ sellerParty.company }}</span>
              </div>
              <div class="sign-row">
                <span class="sign-label">电子签章：</span>
                <div class="stamp-box" v-if="signRecord.sellerStatus === '已签署'">
                  <div class="stamp-circle">电子签章</div>
                </div>
                <span v-else>暂无签章</span>
              </div>
              <div class="sign-row">
                <span class="sign-label">签署时间：</span>
                <span class="sign-val">{{ signRecord.sellerSignTime || '—' }}</span>
              </div>
            </div>
            <!-- 买方签章 -->
            <div class="sign-col">
              <div class="sign-col-header">买方（使用方）</div>
              <div class="sign-row">
                <span class="sign-label">公司名称：</span>
                <span class="sign-val">{{ buyerParty.company }}</span>
              </div>
              <div class="sign-row">
                <span class="sign-label">电子签章：</span>
                <!-- 待签署状态显示去签章按钮，点击打开弹窗 -->
                <el-button v-if="signRecord.buyerStatus === '待签署'" type="primary" size="small" @click="openSignDialog"> 去签章 </el-button>
                <div class="stamp-box" v-else-if="signRecord.buyerStatus === '已签署'">
                  <div class="stamp-circle">电子签章</div>
                </div>
                <span v-else>暂无签章</span>
              </div>
              <div class="sign-row">
                <span class="sign-label">签订时间：</span>
                <span class="sign-val">{{ signRecord.buyerSignTime || '—' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="detail-page-footer">
      <el-button type="primary" plain @click="handleBack">取消</el-button>
      <el-button type="primary" @click="handleSubmit">提交</el-button>
    </div>

    <!-- ========== 新增：确认签署弹窗（完全匹配截图UI） ========== -->
    <el-dialog v-model="signDialogVisible" title="确认签署" width="520px" :close-on-click-modal="false">
      <div class="dialog-top-text">您即将对《数据产品交易合同》进行电子签署。</div>

      <!-- 固定勾选提示浅蓝区块 -->
      <div class="dialog-tip-block">
        <div class="tip-item">
          <el-icon color="#177fff"><Check /></el-icon>
          <span>签署即代表您已仔细阅读并同意合同全部条款。</span>
        </div>
        <div class="tip-item">
          <el-icon color="#177fff"><Check /></el-icon>
          <span>电子签章与纸质签章具有同等法律效力。</span>
        </div>
      </div>

      <!-- 用户确认勾选框 -->
      <div class="dialog-check-item">
        <el-checkbox v-model="agreeSign"> 我已确认合同内容无误，自愿签署电子签章。 </el-checkbox>
      </div>

      <!-- 弹窗底部按钮 -->
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="signDialogVisible = false">取消</el-button>
          <el-button type="primary" :disabled="!agreeSign" @click="confirmSignContract"> 确认签署 </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="ElectronicContract">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Check } from '@element-plus/icons-vue';
import TradeAgreementDialog from '@/components/TradeAgreementDialog/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';

const router = useRouter();
const route = useRoute();

const tradeAgreementVisible = ref(String(route.query.showTradeAgreement || '') === '1');

// 弹窗控制变量
const signDialogVisible = ref(false);
// 签署同意勾选框
const agreeSign = ref(false);

// 合同基础信息
const contractInfo = reactive({
  contractNo: 'HT-2026-052801',
  contractType: '线下合同',
  productName: '产品名称产品名称',
  productId: '643454387f3769064a06100J7372Ehp7',
  seller: 'XXXX科技有限公司',
  amount: '¥128,000.00',
  signTime: '2026-05-29',
  // 有效期拆为起止两个字段，供 TimeRangeText 渲染（原为 mock 拼接字符串 '2026-06-01 至 2027-05-31'）
  validStartTime: '2026-06-01',
  validEndTime: '2027-05-31'
});

// 签署状态
const signRecord = reactive({
  sellerStatus: '已签署',
  buyerStatus: '待签署',
  buyerSignTime: '',
  sellerSignTime: '2026-06-09 17:22:33'
});

// 卖方信息
const sellerParty = reactive({
  company: 'XXX信息科技有限公司',
  phone: '187-2837-4612',
  fileName: '数据产品交易合同.pdf',
  uploadTime: '2026-06-09 17:22:33'
});

// 买方信息
const buyerParty = reactive({
  company: 'XXX信息科技有限公司',
  phone: '189-8273-8491',
  fileName: '',
  uploadTime: ''
});

// 打开签署弹窗
const openSignDialog = () => {
  signDialogVisible.value = true;
  agreeSign.value = false; // 每次打开重置勾选框
};

// 确认签署合同
const confirmSignContract = () => {
  // 模拟签署成功，更新状态
  const now = new Date();
  const formatTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  signRecord.buyerStatus = '已签署';
  signRecord.buyerSignTime = formatTime;

  signDialogVisible.value = false;
  ElMessage.success('电子签署完成！');
};

// 返回页面
const handleBack = () => {
  router.back();
  emit('back');
};

// 提交表单
const handleSubmit = () => {
  emit('submit');
  ElMessage.success('提交成功');
  handleBack();
};
</script>

<style lang="scss" scoped>
// === 全局复用原有样式（完全复制模版基础样式，无改动） ===
// .contract-sign-page {
//   background: #f8f8fc;
// }
.detail-section {
  margin-top: 18px;
  padding: 18px 14px 22px;
  border-radius: 8px;
  background: #fff;
  margin-bottom: 12px;
  box-shadow: 0 4px 16px rgba(20, 46, 92, 0.04);
}
.sign-section {
  width: 320px;
}
.section-title {
  position: relative;
  margin-bottom: 22px;
  padding-left: 10px;
  color: #1f2937;
  font-size: 14px;
  font-weight: 600;
  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}
.info-panel {
  padding: 0 12px 2px;
  background: #fff;
}
.info-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px 64px;
  margin-bottom: 24px;
  align-items: flex-start;
  &:last-child {
    margin-bottom: 0;
  }
}
.single-col-row {
  grid-template-columns: 1fr;
}
.full-col {
  grid-column: span 3;
}
.info-item {
  display: flex;
  min-height: 24px;
  color: #111827;
  font-size: 13px;
  line-height: 24px;
  word-break: break-all;
}
.info-label {
  flex: none;
  color: #303133;
}
.info-value {
  color: #111827;
  // display: flex;
  // align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.price-red {
  color: #f56c6c;
  font-weight: 600;
}
.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  .el-icon {
    color: #177fff;
    font-size: 16px;
  }
}
.top-flex-row {
  display: flex;
  gap: 16px;
  .info-wrap {
    flex: 1;
  }
  .sign-wrap {
    flex-shrink: 0;
  }
}
.upload-flex-row {
  display: flex;
  gap: 16px;
  .party-wrap {
    flex: 1;
  }
}
.party-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  .party-name {
    font-size: 16px;
    font-weight: 600;
    color: #1f2937;
  }
}
.buyerUpload {
  height: 25px;
}
.sign-line {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
}
.sign-time {
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
}

// === 合同正文预览样式 ===
.contract-preview-block {
  padding: 30px 40px;
}
.contract-content {
  width: 100%;
}
.contract-main-title {
  text-align: center;
  font-size: 20px;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 36px;
}
.contract-chapter {
  margin-bottom: 28px;
}
.chapter-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 16px;
}
.article-item {
  margin-bottom: 12px;
}
.article-text {
  font-size: 14px;
  color: #333;
  line-height: 1.8;
  margin: 0;
  text-indent: 0;
}
.sign-divider {
  width: 100%;
  height: 1px;
  background: #f53f3f;
  margin: 40px 0 32px;
}
.sign-bottom-row {
  display: flex;
  gap: 60px;
}
.sign-col {
  flex: 1;
}
.sign-col-header {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 18px;
  color: #1f2937;
}
.sign-row {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
  min-height: 32px;
}
.sign-label {
  width: 80px;
  font-size: 13px;
  color: #444;
}
.sign-val {
  font-size: 13px;
  color: #222;
}
.stamp-box {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  .stamp-circle {
    width: 72px;
    height: 72px;
    border: 2px solid #d93025;
    border-radius: 50%;
    color: #d93025;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

// ========== 新增：确认签署弹窗专属样式（匹配截图） ==========
:deep(.el-dialog__header) {
  padding: 20px 24px 12px;
}
:deep(.el-dialog__body) {
  padding: 0 24px 20px;
}
.dialog-top-text {
  font-size: 17px;
  color: #2c3e50;
  font-weight: 500;
  margin: 10px 0 20px;
}
.dialog-tip-block {
  background: #edf6ff;
  border-radius: 6px;
  padding: 16px 20px;
  margin-bottom: 20px;
  .tip-item {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: #333;
    margin-bottom: 12px;
    &:last-child {
      margin-bottom: 0;
    }
  }
}
.dialog-check-item {
  font-size: 14px;
  color: #333;
  padding-bottom: 10px;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
}
</style>
