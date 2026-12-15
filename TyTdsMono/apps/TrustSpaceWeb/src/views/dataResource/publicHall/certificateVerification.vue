<!--
  标题：         certificateVerification.vue
  功能：         证书验证
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.0
  创建信息：     Created by 纪计伟 on 2026-06-10
 -->
<template>
  <div class="cert-verify-page">
    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input v-model="certNo" placeholder="请输入证书编号" style="width: 70%" clearable @keyup.enter="handleVerify">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button type="primary" @click="handleVerify">立即验证</el-button>
      <el-button @click="qrDialogVisible = true">扫码验证</el-button>
    </div>

    <!-- 验证结果卡片 -->
    <div class="result-card" v-if="verifyResult">
      <div class="card-header">
        <h2 class="status-title">证书有效</h2>
        <p class="status-desc">该证书经验证真实有效，可用于数据交易合规证明</p>
      </div>
      <div class="card-body">
        <div class="info-item">
          <span class="label">名称：</span>
          <span class="value">{{ verifyResult.name }}</span>
        </div>
        <div class="info-item">
          <span class="label">持有人：</span>
          <span class="value">{{ verifyResult.owner }}</span>
        </div>
        <div class="info-item">
          <span class="label">颁证日期：</span>
          <span class="value">{{ verifyResult.issueDate }}</span>
        </div>
        <div class="info-item">
          <span class="label">有效期至：</span>
          <span class="value">{{ verifyResult.expireDate }}</span>
        </div>
      </div>
      <div class="card-footer">
        <el-button type="primary" @click="previewCert">预览证书</el-button>
        <el-button @click="downloadCert">下载证书PDF</el-button>
      </div>
    </div>

    <!-- 证书不存在提示 -->
    <div class="empty-result-card" v-if="showEmptyResult">
      <h2 class="empty-title">证书不存在</h2>
      <p class="empty-desc">未找到该证书，请核对编号是否正确</p>
    </div>

    <!-- 扫码验证弹窗 -->
    <el-dialog v-model="qrDialogVisible" title="扫描二维码验证" width="350px" :close-on-click-modal="false">
      <div class="qr-dialog-content">
        <div class="qr-code-box">
          <!-- 这里可以替换为真实二维码组件，比如 qrcode-vue3 -->
          <div class="qr-placeholder">
            <!-- 模拟二维码 -->
            <svg width="200" height="200" viewBox="0 0 200 200">
              <rect fill="#fff" width="200" height="200" />
              <g fill="#000">
                <!-- 三个角的定位点 -->
                <rect x="10" y="10" width="40" height="40" />
                <rect x="145" y="10" width="40" height="40" />
                <rect x="10" y="145" width="40" height="40" />
                <rect x="20" y="20" width="20" height="20" fill="#fff" />
                <rect x="155" y="20" width="20" height="20" fill="#fff" />
                <rect x="20" y="155" width="20" height="20" fill="#fff" />
                <rect x="25" y="25" width="10" height="10" />
                <rect x="160" y="25" width="10" height="10" />
                <rect x="25" y="160" width="10" height="10" />
                <!-- 随机模拟模块 -->
                <rect x="60" y="30" width="10" height="10" />
                <rect x="80" y="50" width="10" height="10" />
                <rect x="100" y="70" width="10" height="10" />
                <rect x="120" y="90" width="10" height="10" />
                <rect x="40" y="80" width="10" height="10" />
                <rect x="60" y="100" width="10" height="10" />
                <rect x="80" y="120" width="10" height="10" />
                <rect x="100" y="140" width="10" height="10" />
                <rect x="120" y="160" width="10" height="10" />
                <rect x="140" y="40" width="10" height="10" />
                <rect x="160" y="60" width="10" height="10" />
                <rect x="30" y="110" width="10" height="10" />
                <rect x="50" y="130" width="10" height="10" />
                <rect x="70" y="150" width="10" height="10" />
                <rect x="90" y="30" width="10" height="10" />
                <rect x="110" y="50" width="10" height="10" />
                <rect x="130" y="70" width="10" height="10" />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';

interface CertInfo {
  name: string;
  owner: string;
  issueDate: string;
  expireDate: string;
}

const certNo = ref('');
const verifyResult = ref<CertInfo | null>(null);
const showEmptyResult = ref(false);
const qrDialogVisible = ref(false);

// 模拟验证通过数据
const mockCertInfo: CertInfo = {
  name: '全国企业工商信息数据集',
  owner: '北京数据科技有限公司',
  issueDate: '2026-05-10',
  expireDate: '2028-05-10'
};

const handleVerify = () => {
  if (!certNo.value.trim()) {
    ElMessage.warning('请输入证书编号');
    return;
  }
  showEmptyResult.value = false;
  // 模拟逻辑：输入"不存在"则返回空，否则返回有效
  if (certNo.value === '不存在') {
    verifyResult.value = null;
    showEmptyResult.value = true;
    return;
  }
  verifyResult.value = mockCertInfo;
  ElMessage.success('证书验证成功');
};

const previewCert = () => {
  ElMessage.info('预览证书');
};

const downloadCert = () => {
  ElMessage.info('下载证书PDF');
};
</script>

<style lang="scss" scoped>
.cert-verify-page {
  padding: 20px;
  // background: #f5f5f5;
  min-height: 100vh;

  .search-bar {
    background: #fff;
    padding: 16px 20px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 30px;
  }

  .result-card {
    max-width: 550px;
    margin: 0 auto;
    background: #e6f9ef;
    border-radius: 8px;
    padding: 30px;

    .card-header {
      margin-bottom: 30px;

      .status-title {
        font-size: 24px;
        color: #36b37e;
        margin: 0 0 10px 0;
      }

      .status-desc {
        font-size: 16px;
        color: #36b37e;
        margin: 0;
      }
    }

    .card-body {
      margin-bottom: 40px;

      .info-item {
        display: flex;
        align-items: center;
        margin-bottom: 16px;
        font-size: 16px;

        .label {
          color: #36b37e;
          white-space: nowrap;
        }

        .value {
          color: #36b37e;
          font-weight: 500;
        }
      }
    }

    .card-footer {
      display: flex;
      justify-content: space-around;
      gap: 20px;
    }
  }

  .empty-result-card {
    max-width: 800px;
    margin: 0 auto;
    padding: 30px;
    border: 1px solid #d9d9d9;
    border-radius: 4px;

    .empty-title {
      font-size: 22px;
      color: #303133;
      margin: 0 0 10px 0;
    }

    .empty-desc {
      font-size: 16px;
      color: #909399;
      margin: 0;
    }
  }
}

/* 扫码弹窗样式 */
.qr-dialog-content {
  display: flex;
  justify-content: center;
  padding: 20px 0;

  .qr-code-box {
    width: 200px;
    height: 200px;
    border: 1px solid #ebeef5;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
</style>
