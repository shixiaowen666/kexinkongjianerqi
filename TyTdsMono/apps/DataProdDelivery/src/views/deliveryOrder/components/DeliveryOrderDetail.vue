<!--
  标题：         DeliveryOrderDetail.vue
  功能：         交付订单详情展示
  说明：         通过路由参数 id 查询详情
  当前版本：     1.2
  创建信息：     Created by 郭旭东 on 2026-08-06
  修改记录：
    - 2026-10-27：数据规模改用单位名称；更新频率展示为 N次/周期；提交时间改为读取 createTime
    - 2026-10-27：声明信息按登记审核详情字段取 dataProductOthersEntity
    - 2026-11-09 沈鑫：合约有效期/覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间，原为「至」拼接插值）
-->
<template>
  <div class="auth-detail-page detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回栏：公共 BackBar 统一样式 -->
      <BackBar @click="goBack" />
      <div class="detail-section basic-section">
        <!-- 交付阶段独占一行（字典 delivery_phase_status） -->
        <div v-if="detail.deliveryPhase || detail.deliveryPhaseName" class="delivery-phase-row phase-value">
          <dict-tag :options="delivery_phase_status" :value="detail.deliveryPhase" />
        </div>

        <div class="info-panel">
          <div class="info-row">
            <el-tooltip effect="dark" placement="top" :content="`订单编号：${detail.orderNo || ''}`" :visible="activeInfoTooltip === 'orderNo'">
              <div class="info-item" @mouseenter="handleInfoMouseEnter('orderNo', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">订单编号：</span><span class="info-value">{{ detail.orderNo }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`产品名称：${detail.productName || ''}`"
              :visible="activeInfoTooltip === 'productName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('productName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">产品名称：</span><span class="info-value">{{ detail.productName }}</span>
              </div>
            </el-tooltip>
            <el-tooltip effect="dark" placement="top" :content="`产品标识：${detail.productNo || ''}`" :visible="activeInfoTooltip === 'productNo'">
              <div class="info-item" @mouseenter="handleInfoMouseEnter('productNo', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">产品标识：</span><span class="info-value">{{ detail.productNo || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`行业分类：${detail.industryName || ''}`"
              :visible="activeInfoTooltip === 'industryName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('industryName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">行业分类：</span><span class="info-value">{{ detail.industryName }}</span>
              </div>
            </el-tooltip>
            <el-tooltip effect="dark" placement="top" :content="`创建时间：${detail.createTime || ''}`" :visible="activeInfoTooltip === 'createTime'">
              <div class="info-item" @mouseenter="handleInfoMouseEnter('createTime', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">创建时间：</span><span class="info-value">{{ detail.createTime || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip effect="dark" placement="top" :content="`订单金额：${orderAmountText}`" :visible="activeInfoTooltip === 'totalAmount'">
              <div class="info-item" @mouseenter="handleInfoMouseEnter('totalAmount', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">订单金额：</span>
                <strong v-if="orderAmountText !== '无'" class="amount-text">{{ orderAmountText }}</strong>
                <span v-else class="info-value">无</span>
              </div>
            </el-tooltip>
            <template v-for="item in feeItems" :key="item.label">
              <el-tooltip effect="dark" placement="top" :content="`${item.label}：${item.text}`" :visible="activeInfoTooltip === item.key">
                <div class="info-item" @mouseenter="handleInfoMouseEnter(item.key, $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">{{ item.label }}：</span><strong class="amount-text">{{ item.text }}</strong>
                </div>
              </el-tooltip>
            </template>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`数据提供方：${detail.sellerCompanyName || ''}`"
              :visible="activeInfoTooltip === 'sellerCompanyName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('sellerCompanyName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">数据提供方：</span><span class="info-value">{{ detail.sellerCompanyName }}</span>
              </div>
            </el-tooltip>
            <el-tooltip effect="dark" placement="top" :content="`数据需求方：${detail.buyerName || ''}`" :visible="activeInfoTooltip === 'buyerName'">
              <div class="info-item" @mouseenter="handleInfoMouseEnter('buyerName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">数据需求方：</span><span class="info-value">{{ detail.buyerName }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`交付方式：${detail.deliveryMethodName || ''}`"
              :visible="activeInfoTooltip === 'deliveryMethodName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('deliveryMethodName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">交付方式：</span><span class="blue-value">{{ detail.deliveryMethodName || '无' }}</span>
              </div>
            </el-tooltip>
          </div>
        </div>
      </div>

      <!-- Tab区块和内容区域 - 统一白色背景 -->
      <div class="detail-section tab-content-section">
        <el-tabs v-model="activeTab" class="detail-tabs-inner" @tab-change="handleTabChange">
          <el-tab-pane label="基本信息" name="basic"></el-tab-pane>
          <el-tab-pane label="流转信息" name="flow"></el-tab-pane>
          <el-tab-pane label="交付物" name="delivery"></el-tab-pane>
          <el-tab-pane label="履约证明" name="record"></el-tab-pane>
        </el-tabs>

        <!-- 基本信息内容 -->
        <div v-show="activeTab === 'basic'" class="tab-content">
          <div class="content-block">
            <div class="section-title">数字合约信息</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`合约名称：${basicInfo.contractName || ''}`"
                  :visible="activeInfoTooltip === 'contractName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">合约名称：</span><span class="info-value">{{ basicInfo.contractName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`合约标识：${basicInfo.contractNo || ''}`"
                  :visible="activeInfoTooltip === 'contractNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">合约标识：</span>
                    <span v-if="basicInfo.contractNo" class="info-value">{{ basicInfo.contractNo }}</span>
                    <span v-else>无</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`合约签订时间：${basicInfo.signTime || ''}`"
                  :visible="activeInfoTooltip === 'signTime'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('signTime', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">合约签订时间：</span><span class="info-value">{{ basicInfo.signTime || '无' }}</span>
                  </div>
                </el-tooltip>
                <!-- 合约有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`合约有效期：${basicInfo.validStartTime && basicInfo.validEndTime ? basicInfo.validStartTime + ' 至 ' + basicInfo.validEndTime : ''}`"
                  :visible="activeInfoTooltip === 'contractValidPeriod'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractValidPeriod', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">合约有效期：</span>
                    <TimeRangeText :start="basicInfo.validStartTime ?? ''" :end="basicInfo.validEndTime ?? ''" placeholder="无" />
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <div class="content-block">
            <div class="section-title">连接器信息</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据需方连接器：${basicInfo.buyerConnNo || ''}`"
                  :visible="activeInfoTooltip === 'buyerConnNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('buyerConnNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据需方连接器：</span><span class="info-value">{{ basicInfo.buyerConnNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据供方连接器：${basicInfo.sellerConnNo || ''}`"
                  :visible="activeInfoTooltip === 'sellerConnNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('sellerConnNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据供方连接器：</span><span class="info-value">{{ basicInfo.sellerConnNo || '无' }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <div class="content-block">
            <div class="section-title">使用控制策略</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`主体：${basicInfo.contractAccessor || ''}`"
                  :visible="activeInfoTooltip === 'contractAccessor'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractAccessor', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">主体：</span><span class="info-value">{{ basicInfo.contractAccessor || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`统一社会信用代码：${basicInfo.contractcreditCode || ''}`"
                  :visible="activeInfoTooltip === 'contractcreditCode'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractcreditCode', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">统一社会信用代码：</span><span class="info-value">{{ basicInfo.contractcreditCode || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`使用有效期限制：${basicInfo.contractValidTime || ''}`"
                  :visible="activeInfoTooltip === 'contractValidTime'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractValidTime', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">使用有效期限制：</span><span class="info-value">{{ basicInfo.contractValidTime || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`并发限制：${basicInfo.contractConcurrentAccessLimit || ''}`"
                  :visible="activeInfoTooltip === 'contractConcurrentAccessLimit'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractConcurrentAccessLimit', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">并发限制：</span><span class="info-value">{{ basicInfo.contractConcurrentAccessLimit || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`调用次数限制：${basicInfo.contractUseCount || ''}`"
                  :visible="activeInfoTooltip === 'contractUseCount'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('contractUseCount', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">调用次数限制：</span><span class="info-value">{{ basicInfo.contractUseCount || '无' }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>
        </div>

        <!-- 流转信息内容 -->
        <div v-show="activeTab === 'flow'" class="tab-content">
          <div class="content-block">
            <div class="section-title">流转信息</div>
            <div v-if="flowPhaseList.length > 0" class="flow-phase-list">
              <div v-for="(phase, index) in flowPhaseList" :key="phase.id" class="flow-phase-item">
                <!-- 左侧图标 -->
                <div class="flow-phase-icon" :class="{ 'flow-phase-icon-error': isPhaseError(phase) }">
                  <img src="@/assets/images/flow-phase-passed.png" alt="通过" />
                </div>
                <!-- 右侧内容 -->
                <div class="flow-phase-content" :class="{ 'flow-phase-content-error': isPhaseError(phase) }">
                  <div class="flow-phase-info">
                    <div class="flow-phase-row">
                      <span class="flow-phase-title">{{ phase.phaseName }}</span>
                      <span class="flow-phase-label">存证哈希：</span>
                      <span class="flow-phase-value">{{ phase.chainHash || '无' }}</span>
                    </div>
                    <div class="flow-phase-row">
                      <span class="flow-phase-time">{{ phase.chainTime }}</span>
                    </div>
                    <div class="flow-phase-row">
                      <dict-tag :options="ev_cert_status" :value="phase.evCertStatus" />
                    </div>
                  </div>
                  <!-- 详情按钮 -->
                  <div class="flow-phase-action">
                    <el-button v-if="isPhaseError(phase)" type="primary" class="retry-button" @click="handleRetryChain(phase)"
                      >重新发起上链</el-button
                    >
                    <el-button type="primary" plain class="detail-button" @click="handlePhaseDetail(phase)">详情</el-button>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="empty-content">暂无流转信息</div>
          </div>
        </div>
        <div v-show="activeTab === 'delivery'" class="tab-content">
          <!-- 基本信息 -->
          <div class="content-block">
            <div class="section-title">基本信息</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据产品名称：${productInfo.productName || ''}`"
                  :visible="activeInfoTooltip === 'productInfoName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('productInfoName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据产品名称：</span><span class="info-value">{{ productInfo.productName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据产品标识：${productInfo.prodNo || ''}`"
                  :visible="activeInfoTooltip === 'prodNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('prodNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据产品标识：</span><span class="info-value">{{ productInfo.prodNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`产品类型：${productInfo.productTypeName || ''}`"
                  :visible="activeInfoTooltip === 'productTypeName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('productTypeName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">产品类型：</span><span class="info-value">{{ productInfo.productTypeName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`行业类型：${productInfo.industryName || ''}`"
                  :visible="activeInfoTooltip === 'productInfoIndustryName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('productInfoIndustryName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">行业类型：</span><span class="info-value">{{ productInfo.industryName || '无' }}</span>
                  </div>
                </el-tooltip>
                <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                <el-tooltip effect="dark" placement="top" :content="`覆盖时间范围：${timeRangeText}`" :visible="activeInfoTooltip === 'timeRange'">
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('timeRange', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">覆盖时间范围：</span>
                    <span class="info-value">
                      <TimeRangeText :start="productInfo.timeRangeStart ?? ''" :end="productInfo.timeRangeEnd ?? ''" placeholder="无" />
                    </span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`是否涉及个人信息：${productInfo.personalInformation || ''}`"
                  :visible="activeInfoTooltip === 'personalInformation'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('personalInformation', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">是否涉及个人信息：</span><span class="info-value">{{ productInfo.personalInformation || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`授权使用：${productInfo.authorize === 1 ? '是' : productInfo.authorize === 0 ? '否' : ''}`"
                  :visible="activeInfoTooltip === 'authorize'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('authorize', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">授权使用：</span
                    ><span class="info-value">{{ productInfo.authorize === 1 ? '是' : productInfo.authorize === 0 ? '否' : '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`使用限制：${productInfo.limitations || ''}`"
                  :visible="activeInfoTooltip === 'limitations'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('limitations', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">使用限制：</span><span class="info-value">{{ productInfo.limitations || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`地域分类：${productInfo.productRegion || ''}`"
                  :visible="activeInfoTooltip === 'productRegion'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('productRegion', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">地域分类：</span><span class="info-value">{{ productInfo.productRegion || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`登记类型：${productInfo.registerTypeName || ''}`"
                  :visible="activeInfoTooltip === 'registerTypeName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('registerTypeName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">登记类型：</span><span class="info-value">{{ productInfo.registerTypeName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`提交时间：${productInfo.createTime || ''}`"
                  :visible="activeInfoTooltip === 'submitTime'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('submitTime', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">提交时间：</span><span class="info-value">{{ productInfo.createTime || '无' }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <!-- 持有方信息 -->
          <div class="content-block">
            <div class="section-title">持有方信息</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`产品持有方：${productInfo.providerName || ''}`"
                  :visible="activeInfoTooltip === 'providerName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('providerName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">产品持有方：</span><span class="info-value">{{ productInfo.providerName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`提供方主体类型：${productInfo.providerTypeName || ''}`"
                  :visible="activeInfoTooltip === 'providerTypeName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('providerTypeName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">提供方主体类型：</span><span class="info-value">{{ productInfo.providerTypeName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`持有方标识码：${productInfo.identityId || ''}`"
                  :visible="activeInfoTooltip === 'identityId'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('identityId', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">持有方标识码：</span><span class="info-value">{{ productInfo.identityId || '无' }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <!-- 声明信息 -->
          <div class="content-block">
            <div class="section-title">声明信息</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据样例：${getFileListText(declareFiles.sample)}`"
                  :visible="activeInfoTooltip === 'dataSample'"
                >
                  <div class="info-item file-item" @mouseenter="handleInfoMouseEnter('dataSample', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据样例：</span>
                    <span class="info-value">
                      <template v-if="declareFiles.sample.length">
                        <el-link
                          v-for="(file, idx) in declareFiles.sample"
                          :key="`dataSample-${file.ossId}-${idx}`"
                          type="primary"
                          :underline="false"
                          class="file-link"
                          @click="previewFile(file)"
                        >
                          <el-icon><Paperclip /></el-icon>
                          {{ file.fileName || '附件' }}
                        </el-link>
                      </template>
                      <span v-else>无</span>
                    </span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`合法合规声明：${getFileListText(declareFiles.legal)}`"
                  :visible="activeInfoTooltip === 'complianceLegal'"
                >
                  <div class="info-item file-item" @mouseenter="handleInfoMouseEnter('complianceLegal', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">合法合规声明：</span>
                    <span class="info-value">
                      <template v-if="declareFiles.legal.length">
                        <el-link
                          v-for="(file, idx) in declareFiles.legal"
                          :key="`compliance-${file.ossId}-${idx}`"
                          type="primary"
                          :underline="false"
                          class="file-link"
                          @click="previewFile(file)"
                        >
                          <el-icon><Paperclip /></el-icon>
                          {{ file.fileName || '附件' }}
                        </el-link>
                      </template>
                      <span v-else>无</span>
                    </span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据源来源声明：${getFileListText(declareFiles.source)}`"
                  :visible="activeInfoTooltip === 'datasource'"
                >
                  <div class="info-item file-item" @mouseenter="handleInfoMouseEnter('datasource', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据源来源声明：</span>
                    <span class="info-value">
                      <template v-if="declareFiles.source.length">
                        <el-link
                          v-for="(file, idx) in declareFiles.source"
                          :key="`datasource-${file.ossId}-${idx}`"
                          type="primary"
                          :underline="false"
                          class="file-link"
                          @click="previewFile(file)"
                        >
                          <el-icon><Paperclip /></el-icon>
                          {{ file.fileName || '附件' }}
                        </el-link>
                      </template>
                      <span v-else>无</span>
                    </span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`安全分级分类：${getFileListText(declareFiles.security)}`"
                  :visible="activeInfoTooltip === 'safeLevel'"
                >
                  <div class="info-item file-item" @mouseenter="handleInfoMouseEnter('safeLevel', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">安全分级分类：</span>
                    <span class="info-value">
                      <template v-if="declareFiles.security.length">
                        <el-link
                          v-for="(file, idx) in declareFiles.security"
                          :key="`safeLevel-${file.ossId}-${idx}`"
                          type="primary"
                          :underline="false"
                          class="file-link"
                          @click="previewFile(file)"
                        >
                          <el-icon><Paperclip /></el-icon>
                          {{ file.fileName || '附件' }}
                        </el-link>
                      </template>
                      <span v-else>无</span>
                    </span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据质量、产品价值评估报告：${getFileListText(declareFiles.evalReport)}`"
                  :visible="activeInfoTooltip === 'evaluation'"
                >
                  <div class="info-item file-item wide-item" @mouseenter="handleInfoMouseEnter('evaluation', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据质量、产品价值评估报告：</span>
                    <span class="info-value">
                      <template v-if="declareFiles.evalReport.length">
                        <el-link
                          v-for="(file, idx) in declareFiles.evalReport"
                          :key="`evaluation-${file.ossId}-${idx}`"
                          type="primary"
                          :underline="false"
                          class="file-link"
                          @click="previewFile(file)"
                        >
                          <el-icon><Paperclip /></el-icon>
                          {{ file.fileName || '附件' }}
                        </el-link>
                      </template>
                      <span v-else>无</span>
                    </span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <!-- 数据概览 -->
          <div class="content-block">
            <div class="section-title">数据概览</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`选择关联数据：${productInfo.relatedDataResource || ''}`"
                  :visible="activeInfoTooltip === 'relatedDataResource'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('relatedDataResource', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">选择关联数据：</span><span class="info-value">{{ productInfo.relatedDataResource || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据资源标识码：${productInfo.dataResourceNo || ''}`"
                  :visible="activeInfoTooltip === 'dataResourceNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('dataResourceNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据资源标识码：</span><span class="info-value">{{ productInfo.dataResourceNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据主体：${productInfo.dataSubjectName || ''}`"
                  :visible="activeInfoTooltip === 'dataSubjectName'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('dataSubjectName', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据主体：</span><span class="info-value">{{ productInfo.dataSubjectName || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip effect="dark" placement="top" :content="`数据规模：${dataSizeText}`" :visible="activeInfoTooltip === 'dataSize'">
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('dataSize', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据规模：</span><span class="info-value">{{ dataSizeText }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`更新频率：${updateFrequencyText}`"
                  :visible="activeInfoTooltip === 'updateFrequency'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('updateFrequency', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">更新频率：</span><span class="info-value">{{ updateFrequencyText }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <!-- 入参字段详情 -->
          <div class="content-block">
            <div class="section-title">入参字段详情</div>
            <div class="table-panel">
              <el-table :data="inputFieldsData" border stripe class="fields-table">
                <el-table-column label="字段名称" prop="fieldName" min-width="120">
                  <template #default="{ row }">
                    {{ row.fieldName || '无' }}
                  </template>
                </el-table-column>
                <el-table-column label="字段类型" prop="fieldType" min-width="120">
                  <template #default="{ row }">
                    {{ row.fieldType || '无' }}
                  </template>
                </el-table-column>
              </el-table>
              <pagination
                v-model:page="inputFieldsPage"
                v-model:limit="inputFieldsPageSize"
                :total="inputFieldsTotal"
                :page-sizes="[10, 20, 50, 100]"
                class="fields-pagination"
              />
            </div>
          </div>

          <!-- 出参字段详情 -->
          <div class="content-block">
            <div class="section-title">出参字段详情</div>
            <div class="table-panel">
              <el-table :data="outputFieldsData" border stripe class="fields-table">
                <el-table-column label="字段名称" prop="fieldName" min-width="120">
                  <template #default="{ row }">
                    {{ row.fieldName || '无' }}
                  </template>
                </el-table-column>
                <el-table-column label="字段类型" prop="fieldType" min-width="120">
                  <template #default="{ row }">
                    {{ row.fieldType || '无' }}
                  </template>
                </el-table-column>
              </el-table>
              <pagination
                v-model:page="outputFieldsPage"
                v-model:limit="outputFieldsPageSize"
                :total="outputFieldsTotal"
                :page-sizes="[10, 20, 50, 100]"
                class="fields-pagination"
              />
            </div>
          </div>
        </div>
        <!-- 履约证明内容 -->
        <div v-show="activeTab === 'record'" class="tab-content">
          <!-- 基本信息 -->
          <div class="content-block">
            <div class="section-title">基本信息</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`履约证明编号：${performanceInfo.performanceNo || ''}`"
                  :visible="activeInfoTooltip === 'performanceNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('performanceNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">履约证明编号：</span><span class="info-value">{{ performanceInfo.performanceNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`关联交付订单号：${performanceInfo.orderNo || ''}`"
                  :visible="activeInfoTooltip === 'performanceOrderNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('performanceOrderNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">关联交付订单号：</span><span class="blue-value">{{ performanceInfo.orderNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`产品标识：${performanceInfo.productNo || ''}`"
                  :visible="activeInfoTooltip === 'performanceProductNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('performanceProductNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">产品标识：</span><span class="blue-value">{{ performanceInfo.productNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`绑定数字合约编号：${performanceInfo.contractNo || ''}`"
                  :visible="activeInfoTooltip === 'performanceContractNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('performanceContractNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">绑定数字合约编号：</span><span class="blue-value">{{ performanceInfo.contractNo || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据需方主体ID：${performanceInfo.buyeridentityId || ''}`"
                  :visible="activeInfoTooltip === 'buyeridentityId'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('buyeridentityId', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据需方主体ID：</span><span class="blue-value">{{ performanceInfo.buyeridentityId || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据提供方主体ID：${performanceInfo.sellerCompanyNo || ''}`"
                  :visible="activeInfoTooltip === 'sellerCompanyNo'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('sellerCompanyNo', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据提供方主体ID：</span><span class="blue-value">{{ performanceInfo.sellerCompanyNo || '无' }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <!-- 参与方数字签名凭证 -->
          <div class="content-block">
            <div class="section-title">参与方数字签名凭证</div>
            <div class="info-panel">
              <div class="info-row">
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据需方数字签名：${performanceInfo.useSign || ''}`"
                  :visible="activeInfoTooltip === 'useSign'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('useSign', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据需方数字签名：</span><span class="info-value">{{ performanceInfo.useSign || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`数据提供方数字签名：${performanceInfo.providerSign || ''}`"
                  :visible="activeInfoTooltip === 'providerSign'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('providerSign', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">数据提供方数字签名：</span><span class="info-value">{{ performanceInfo.providerSign || '无' }}</span>
                  </div>
                </el-tooltip>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="`平台运营方数字签名：${performanceInfo.platformSign || ''}`"
                  :visible="activeInfoTooltip === 'platformSign'"
                >
                  <div class="info-item" @mouseenter="handleInfoMouseEnter('platformSign', $event)" @mouseleave="hideInfoTooltip">
                    <span class="info-label">平台运营方数字签名：</span><span class="info-value">{{ performanceInfo.platformSign || '无' }}</span>
                  </div>
                </el-tooltip>
              </div>
            </div>
          </div>

          <!-- 数据概览 -->
          <div class="content-block">
            <div class="section-title">数据概览</div>
            <div class="info-panel">
              <template v-if="performanceInfo.phaseTimes && performanceInfo.phaseTimes.length">
                <div class="info-row">
                  <el-tooltip
                    v-for="(phase, index) in performanceInfo.phaseTimes"
                    :key="`${phase.orderStatus}-${index}`"
                    effect="dark"
                    placement="top"
                    :content="`${phase.orderStatusName || ''}：${phase.createTime || ''}`"
                    :visible="activeInfoTooltip === `phaseTime-${index}`"
                  >
                    <div class="info-item" @mouseenter="handleInfoMouseEnter(`phaseTime-${index}`, $event)" @mouseleave="hideInfoTooltip">
                      <span class="info-label">
                        <dict-tag
                          v-if="phase.orderStatus !== undefined && phase.orderStatus !== null && phase.orderStatus !== ''"
                          :options="order_status"
                          :value="phase.orderStatus"
                        />
                        <template v-else>{{ phase.orderStatusName || '无' }}</template>
                        ：
                      </span>
                      <span class="info-value">{{ phase.createTime || '无' }}</span>
                    </div>
                  </el-tooltip>
                </div>
              </template>
              <div v-else class="info-row">
                <div class="info-item">暂无数据</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 文件预览弹窗 -->
    <FileViewer v-model="previewVisible" :oss-id="previewOssId" :file-name="previewFileName" :show-download="true" />

    <!-- 区块链详情弹框 -->
    <BlockchainDetailDialog v-model="blockchainDetailDialogVisible" :query-params="blockchainDetailQueryParams" />
  </div>
</template>

<script lang="ts" setup name="DeliveryOrderDetail">
import { computed, getCurrentInstance, reactive, ref, onMounted, toRefs } from 'vue';
import { BackBar } from '@trustspace/components';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Paperclip } from '@element-plus/icons-vue';
import {
  getDeliveryOrderCommon,
  getDeliveryOrderBasic,
  getDeliveryOrderProduct,
  getDeliveryOrderPerformance,
  getDeliveryOrderFlowPhaseList,
  reOnChainFlowPhase
} from '@/api/deliveryOrder';
import FileViewer from '@/components/FileViewer/index.vue';
import { TimeRangeText } from '@trustspace/components';
import BlockchainDetailDialog from './BlockchainDetailDialog.vue';
import { useUserStore } from '@/store/modules/user';
import {
  resolveDeliveryOthersFileList,
  type DeliveryOrderCommonInfo,
  type DeliveryOrderBasicInfo,
  type DeliveryOrderProductInfo,
  type DeliveryOrderPerformanceInfo,
  type DeliveryOssFileItem,
  type FlowPhaseInfo,
  type FlowPhaseDetailQuery,
  type FlowPhaseReOnChainQuery
} from '@/api/deliveryOrder/types';

const route = useRoute();
const router = useRouter();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 状态字典：交付阶段 / 存证状态 / 订单状态 */
const { delivery_phase_status, ev_cert_status, order_status } = toRefs<any>(
  proxy?.useDict('delivery_phase_status', 'ev_cert_status', 'order_status')
);

const detail = reactive<any>({
  orderId: '',
  orderNo: '',
  productId: '',
  productName: '',
  productNo: '',
  industry: '',
  industryName: '',
  createTime: null,
  totalAmount: 0,
  buyerFeeAmountValue: null,
  sellerFeeAmountValue: null,
  buyerName: '',
  sellerCompanyName: '',
  deliveryMethod: '',
  deliveryMethodName: '',
  deliveryPhase: '',
  deliveryPhaseName: ''
});

// 基本信息数据对象
const basicInfo = reactive<any>({
  orderId: '',
  contractName: '',
  contractNo: '',
  signTime: '',
  validStartTime: '',
  validEndTime: '',
  buyerConnNo: '',
  sellerConnNo: '',
  contractAccessor: '',
  contractcreditCode: '',
  contractValidTime: '',
  contractUseCount: '',
  contractConcurrentAccessLimit: ''
});

// 交付物信息数据对象
const productInfo = reactive<any>({
  prodId: '',
  productName: '',
  prodNo: '',
  productType: '',
  productTypeName: '',
  industry: '',
  industryName: '',
  timeRangeStart: '',
  timeRangeEnd: '',
  registerType: '',
  registerTypeName: '',
  personalInformation: '',
  authorize: null,
  createTime: '',
  productRegion: '',
  limitations: '',
  description: '',
  providerName: '',
  providerType: '',
  providerTypeName: '',
  identityId: '',
  relatedDataResource: '',
  dataResourceNo: '',
  entityInformation: '',
  dataSize: 0,
  dataSizeUnit: '',
  dataSizeUnitName: '',
  updateFrequency: 0,
  updateFrequencyUnit: '',
  updateFrequencyUnitName: '',
  updateTime: '',
  dataSubject: '',
  dataSubjectName: '',
  dataSampleList: [],
  complianceLegalStatementList: [],
  datasourceStatementList: [],
  safeLevelList: [],
  evaluationReportList: [],
  commissionList: [],
  dataProductOtherEntity: null
});

/** 声明材料，字段与登记审核详情 dataProductOthersEntity 一致 */
const declareFiles = computed(() => {
  const o = productInfo.dataProductOthersEntity || productInfo.dataProductOtherEntity;
  return {
    sample: resolveDeliveryOthersFileList([o?.dataSampleOssIdList], {
      ossId: o?.dataSampleOssId,
      fileName: o?.dataSampleOssIdFileName || o?.dataSampleFileName || o?.dataSampleFilename,
      fileUrl: o?.dataSampleOssIdFileUrl
    }),
    legal: resolveDeliveryOthersFileList([o?.complianceAndLegalStatementOssIdList, o?.complianceLegalStatementOssIdList], {
      ossId: o?.complianceAndLegalStatementOssId || o?.complianceLegalStatementOssId,
      fileName: o?.complianceAndLegalStatementFileName || o?.complianceLegalStatementOssIdFileName || o?.complianceLegalStatementFilename,
      fileUrl: o?.complianceLegalStatementOssIdFileUrl
    }),
    source: resolveDeliveryOthersFileList([o?.dataSourceStatementOssIdList, o?.datasourceStatementOssIdList], {
      ossId: o?.dataSourceStatementOssId || o?.datasourceStatementOssId,
      fileName: o?.dataSourceStatementFileName || o?.datasourceStatementOssIdFileName || o?.datasourceStatementFilename,
      fileUrl: o?.datasourceStatementOssIdFileUrl
    }),
    security: resolveDeliveryOthersFileList([o?.safeLevelOssIdList], {
      ossId: o?.safeLevelOssId,
      fileName: o?.safeLevelOssIdFileName || o?.safeLevelFileName || o?.safeLevelFilename,
      fileUrl: o?.safeLevelOssIdFileUrl
    }),
    evalReport: resolveDeliveryOthersFileList([o?.evaluationReportOssIdList], {
      ossId: o?.evaluationReportOssId,
      fileName: o?.evaluationReportOssIdFileName || o?.evaluationReportFileName || o?.evaluationReportFilename,
      fileUrl: o?.evaluationReportOssIdFileUrl
    })
  };
});

// 入参字段分页
const inputFieldsPage = ref(1);
const inputFieldsPageSize = ref(10);
const inputFieldsTotal = ref(0);
const inputFieldsData = ref<any[]>([]);

// 出参字段分页
const outputFieldsPage = ref(1);
const outputFieldsPageSize = ref(10);
const outputFieldsTotal = ref(0);
const outputFieldsData = ref<any[]>([]);

// 履约证明信息数据对象
const performanceInfo = reactive<any>({
  id: 0,
  performanceNo: '',
  orderId: '',
  orderNo: '',
  productNo: '',
  contractNo: '',
  buyerConnNo: '',
  buyeridentityId: '',
  sellerCompanyNo: '',
  useSign: '',
  providerSign: '',
  platformSign: '',
  deliveryOrderIssuedDatetime: '',
  dataTransmissionStartDatetime: '',
  dataTransmissionEndDatetime: '',
  recipientAcceptanceConfirmedDatetime: '',
  performanceCertificateReturnedDatetime: ''
});

// 流转信息列表
const flowPhaseList = ref<FlowPhaseInfo[]>([]);

const activeInfoTooltip = ref('');
const activeTab = ref('basic');

const handleTabChange = (tabName: string | number) => {
  if (String(tabName) === 'record' && !performanceInfo.performanceNo) {
    ElMessage.warning('暂无履约证明');
    activeTab.value = 'basic';
  }
};

// 文件预览相关状态
const previewVisible = ref(false);
const previewOssId = ref<string>('');
const previewFileName = ref('');

// 根据登录角色控制服务费展示：买方仅看买方服务费，卖方仅看卖方服务费，管理员/其他角色两个都看
const userStore = useUserStore();
const formatFee = (val: number | null | undefined) => {
  const num = Number(val || 0);
  if (!num) return '¥0';
  return `¥${num.toLocaleString()}`;
};
/** 订单金额：数字 0、字符串 "0" 与服务费一样展示 ¥0，仅 null / undefined / 空串展示「无」 */
const orderAmountText = computed(() => {
  const val = detail.totalAmount;
  if (val === null || val === undefined || val === '') return '无';
  const num = Number(val);
  if (Number.isNaN(num)) return '无';
  if (!num) return '¥0';
  return `¥${num.toLocaleString()}`;
});
const feeItems = computed(() => {
  const roles = userStore.roles || [];
  const isBuyer = roles.includes('BuyerUser');
  const isSeller = roles.includes('MerchantUser');
  const isAdmin = roles.some((r) => r === 'admin' || r === 'superadmin' || r === 'PlatformAdmin');

  const buyer = { key: 'buyerFee', label: '使用方服务费金额', text: formatFee(detail.buyerFeeAmountValue) };
  const seller = { key: 'sellerFee', label: '提供方服务费金额', text: formatFee(detail.sellerFeeAmountValue) };

  // 管理员，或没有明确买卖方角色时，两个都展示
  if (isAdmin || (!isBuyer && !isSeller)) return [buyer, seller];
  if (isBuyer && isSeller) return [buyer, seller];
  if (isBuyer) return [buyer];
  if (isSeller) return [seller];
  return [buyer, seller];
});

// 覆盖时间范围展示值（TimeRangeText 渲染起止原始值，此处文案仅作外层 tooltip 兜底）
const timeRangeText = computed(() => {
  if (productInfo.timeRangeStart && productInfo.timeRangeEnd) {
    return `${productInfo.timeRangeStart} ~ ${productInfo.timeRangeEnd}`;
  }
  return '无';
});

// 计算数据规模文本：数值 + 单位名称（dataSizeUnit 是编码，展示用 dataSizeUnitName）
const dataSizeText = computed(() => {
  if (productInfo.dataSize && productInfo.dataSizeUnitName) {
    return `${productInfo.dataSize}${productInfo.dataSizeUnitName}`;
  }
  return '无';
});

/** 更新频率展示为「2次/月」：数值 + 次/ + 周期（按周更新 → 周） */
const updateFrequencyText = computed(() => {
  const frequency = productInfo.updateFrequency;
  const hasFrequency = frequency !== undefined && frequency !== null && frequency !== '';
  const unitName = String(productInfo.updateFrequencyUnitName || '').trim();
  if (!hasFrequency && !unitName) return '无';
  if (!hasFrequency) return unitName;
  if (unitName.includes('次/')) return `${frequency}${unitName}`;

  const period = unitName.replace(/^按/, '').replace(/更新$/, '');
  const periodText = period === '日' ? '天' : period;
  if (['天', '周', '月', '季', '季度', '年'].includes(periodText)) {
    return `${frequency}次/${periodText}`;
  }
  return unitName || String(frequency);
});

/** 打开声明附件预览：展示 fileName，内容按 ossId 走原有预览 */
const previewFile = (file?: DeliveryOssFileItem | null) => {
  if (file?.ossId == null || file.ossId === '') {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewOssId.value = String(file.ossId);
  previewFileName.value = file.fileName || '文件预览';
  previewVisible.value = true;
};

// 判断阶段是否为失败状态（存证失败：evCertStatus = '3'）
const isPhaseError = (phase: FlowPhaseInfo) => {
  // 根据存证状态判断：3 表示存证失败
  return phase.evCertStatus === '3';
  return phase.statusName && phase.statusName.includes('失败');
};

// 查看流转阶段详情
const blockchainDetailDialogVisible = ref(false);
const blockchainDetailQueryParams = ref<FlowPhaseDetailQuery | null>(null);

const handlePhaseDetail = (phase: FlowPhaseInfo) => {
  // 如果是存证失败状态，提示暂无详情
  if (isPhaseError(phase)) {
    ElMessage.warning('存证失败，暂无存证详情');
    return;
  }

  // 打开区块链详情弹框（不再需要 txHash 参数）
  blockchainDetailQueryParams.value = {
    flowId: phase.flowId,
    phaseId: phase.phaseId
  };
  blockchainDetailDialogVisible.value = true;
};

// 重新发起上链
const handleRetryChain = async (phase: FlowPhaseInfo) => {
  try {
    // 构造请求参数（新接口只需要 flowId 和 phaseId）
    const params: FlowPhaseReOnChainQuery = {
      flowId: phase.flowId,
      phaseId: phase.phaseId
    };

    // 调用重新发起上链接口
    await ElMessageBox.confirm('确认重新发起上链操作吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    const loading = ElMessage({
      message: '上链中，请稍后...',
      type: 'info',
      duration: 0
    });

    try {
      const { data } = await reOnChainFlowPhase(params);

      loading.close();

      if (data) {
        ElMessage.success('上链成功');
        // 刷新流转信息列表
        await getFlowPhaseList(detail.orderId);
      } else {
        ElMessage.error('上链失败');
      }
    } catch (error) {
      loading.close();
      throw error;
    }
  } catch (error) {
    // 用户取消操作
    if (error === 'cancel') {
      return;
    }
    // 遵守规范：不使用console.error，错误由拦截器统一处理
    ElMessage.error('上链操作失败');
  }
};

// 获取流转信息列表
const getFlowPhaseList = async (orderId: string) => {
  if (!orderId) return;

  try {
    const { data } = await getDeliveryOrderFlowPhaseList(orderId);
    flowPhaseList.value = data || [];
  } catch (error) {
    console.error('获取流转信息失败:', error);
    flowPhaseList.value = [];
  }
};

/** 声明附件悬浮提示：拼接 fileName */
const getFileListText = (fileList: DeliveryOssFileItem[]) => {
  if (!fileList?.length) return '';
  return fileList.map((item) => item.fileName || '附件').join(', ');
};

// 获取详情信息
const getDetail = async () => {
  // 从路由参数获取 orderId
  const id = route.params.id as string;
  if (!id) return;

  // 从路由query获取交付阶段信息(列表页传递)
  const deliveryPhaseFromQuery = route.query.deliveryPhase as string;
  const deliveryPhaseNameFromQuery = route.query.deliveryPhaseName as string;

  try {
    // 并发请求公共头信息和基本信息
    const [commonResponse, basicResponse] = await Promise.all([getDeliveryOrderCommon(id), getDeliveryOrderBasic(id)]);

    // axios 拦截器返回 res.data，实际数据在 response.data 中
    if (commonResponse && commonResponse.data) {
      Object.assign(detail, commonResponse.data);

      // 优先使用接口返回的值,如果接口没有则使用列表页传递的值
      if (!commonResponse.data.deliveryPhase && deliveryPhaseFromQuery) {
        detail.deliveryPhase = deliveryPhaseFromQuery;
      }
      if (!commonResponse.data.deliveryPhaseName && deliveryPhaseNameFromQuery) {
        detail.deliveryPhaseName = deliveryPhaseNameFromQuery;
      }

      // 获取流转信息（使用订单ID）
      getFlowPhaseList(id);
    }

    if (basicResponse && basicResponse.data) {
      Object.assign(basicInfo, basicResponse.data);
    }
  } catch {
    // 遵守规范：不使用console.error，错误由拦截器统一处理
    ElMessage.error('加载订单详情失败');
  }
};

// 获取交付物信息
const getProductInfo = async () => {
  const id = route.params.id as string;
  if (!id) return;

  try {
    const productResponse = await getDeliveryOrderProduct(id);

    // axios 拦截器返回 res.data，实际数据在 response.data 中
    if (productResponse && productResponse.data) {
      Object.assign(productInfo, productResponse.data);
    }
  } catch {
    // 遵守规范：不使用console.error，错误由拦截器统一处理
    ElMessage.error('加载交付物信息失败');
  }
};

// 获取履约证明信息
const getPerformanceInfo = async () => {
  const id = route.params.id as string;
  if (!id) return;

  try {
    const performanceResponse = await getDeliveryOrderPerformance(id);

    // axios 拦截器返回 res.data，实际数据在 response.data 中
    if (performanceResponse && performanceResponse.data) {
      Object.assign(performanceInfo, performanceResponse.data);
    }
  } catch {
    // 遵守规范：不使用console.error，错误由拦截器统一处理
    ElMessage.error('加载履约证明信息失败');
  }
};

// 返回列表
const goBack = () => {
  router.push({ path: '/deliveryOrderManage' });
};

const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  activeInfoTooltip.value = target.scrollWidth > target.clientWidth ? key : '';
};

const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

onMounted(() => {
  getDetail();
  getProductInfo();
  getPerformanceInfo();
});
</script>

<style lang="scss" scoped>
// 交付阶段独占一行（状态标签由字典 delivery_phase_status 渲染）
.delivery-phase-row {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 16px;
}

// Tab和内容统一背景样式
.tab-content-section {
  padding: 0;

  .detail-tabs-inner {
    padding: 27px 20px 0px;

    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }

    :deep(.el-tabs__nav-wrap::after) {
      height: 1px;
    }

    :deep(.el-tabs__item) {
      font-size: 16px;
      font-weight: normal;
      height: 47px;
      line-height: 47px;
      padding: 0 20px;

      &.is-active {
        font-weight: 600;
      }
    }

    :deep(.el-tabs__active-bar) {
      height: 2px;
    }
  }

  .tab-content {
    padding: 18px 14px 22px;
  }

  .content-block {
    margin-bottom: 30px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .empty-content {
    padding: 40px 0;
    text-align: center;
    color: #909399;
    font-size: 14px;
  }
}

.info-item {
  min-width: 0;
  overflow: hidden;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  // 右侧内容默认样式：颜色 #262626，字重 600
  font-weight: 600;
  font-size: 14px;
  color: #262626;
  line-height: 25px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  text-overflow: ellipsis;
  white-space: nowrap;

  // 左侧标签：颜色 #404040，字重 400
  .info-label {
    display: inline;
    color: #404040;
    font-weight: 400;
  }

  // 右侧内容：颜色 #262626，字重 600
  .info-value {
    display: inline;
    color: #262626;
    font-weight: 600;
  }

  // 值的默认样式(深灰色 #262626)
  strong:not(.amount-text),
  span:not(.phase-value):not([style]):not(.info-label) {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: 600;
    font-size: 14px;
    color: #262626;
    line-height: 25px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }

  // 蓝色链接样式(合约标识)
  :deep(.el-link) {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: 600;
    font-size: 14px;
    line-height: 25px;
  }

  // 金额和特殊蓝色值
  :deep(.amount-text) {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: 600;
    font-size: 14px;
    color: #177fff;
    line-height: 25px;
  }
}

.info-item-wide {
  grid-column: span 2;
}

.amount-text {
  color: #177fff;
  font-weight: normal;
}

.blue-value {
  color: #177fff;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.wide-item {
  grid-column: span 2;
}

.flow-phase-list {
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.flow-phase-item {
  display: flex;
  gap: 16px;
}

.flow-phase-icon {
  width: 34px;
  height: 134px;
  background: #edf4fd;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  img {
    width: 24px;
    height: 24px;
  }
}

.flow-phase-icon-error {
  background: #ffd9da;
}

.flow-phase-content {
  flex: 1;
  min-width: 0;
  padding: 16px 20px;
  background: #edf4fd;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.flow-phase-content-error {
  background: #ffd9da;
}

.flow-phase-row {
  display: flex;
  align-items: center;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-size: 14px;
  line-height: 20px;
}

.flow-phase-title {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: 500;
  font-size: 16px;
  color: #000000;
  text-align: left;
  font-style: normal;
  text-transform: none;
  flex-shrink: 0;
  min-width: 140px;
}

.flow-phase-label {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: normal;
  font-size: 14px;
  color: #404040;
  text-align: left;
  font-style: normal;
  text-transform: none;
  margin-right: 8px;
}

.flow-phase-value {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: normal;
  font-size: 14px;
  color: #177fff;
  text-align: left;
  font-style: normal;
  text-transform: none;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flow-phase-time {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: normal;
  font-size: 14px;
  color: #999999;
  text-align: right;
  font-style: normal;
  text-transform: none;
  margin-top: 5px;
  margin-bottom: 12px;
}

.flow-phase-status {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: normal;
  font-size: 14px;
  color: #177fff;
  text-align: left;
  font-style: normal;
  text-transform: none;
  margin-bottom: 6px;
}

.file-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 8px;
  vertical-align: top;

  .el-icon {
    font-size: 14px;
    flex-shrink: 0;
  }

  :deep(.el-link__inner) {
    display: inline-block;
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.info-link {
  max-width: calc(100% - 65px);
  vertical-align: top;

  :deep(.el-link__inner) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// 表格区域样式
.table-panel {
  padding: 0 12px 12px;
  background: #fff;
}

.fields-table {
  :deep(.el-table__header) {
    th {
      background: #fafafa;
      font-weight: 500;
      color: #333333;
    }
  }

  :deep(.el-table__body) {
    td {
      color: #666666;
    }
  }
}

.fields-pagination {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>

.flow-phase-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px; } .flow-phase-action { flex-shrink: 0; display: flex;
align-items: center; gap: 12px; } .retry-button { width: 131px; height: 36px; padding: 0; background: #177fff; border-radius: 4px; } .detail-button {
width: 76px; height: 36px; padding: 0; background: transparent !important; }
