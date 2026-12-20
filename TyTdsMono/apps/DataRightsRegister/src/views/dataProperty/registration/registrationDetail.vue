<!--
  标题：         registrationDetail.vue
  功能：         数据产权登记详情
  说明：         按原型：申请信息常驻；登记类型/状态动态区块；接口字段直绑
  当前版本：     3.5
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-07-24：已驳回 / 已撤回区块对接 getRejectedDetail
    -  2026-07-28：详情展示与状态/类型判断对齐系统字典（registration_type / property_status 等）
    -  2026-08-18：续期信息展示对接 renewTime
    -  2026-08-18：转让登记详情对接 dataPropertyTransVo，按原型补齐字段与证明文件
    -  2026-08-20：证书预览 / 下载对接 certificate/download（propertyTransId）
    -  2026-08-20：详情去掉预览下载按钮，点击文件名打开 FileViewer
    -  2026-08-20：变更登记详情纠正：latestChange 为变更前，根对象为变更后
    -  2026-09-01：申请人类型回显改用字典 dt_org_type
    -  2026-09-01：变更登记详情补齐证明文件回显
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
    -  2026-09-23：长期有效标识按字符串比较；无转让记录 ID 时用证书文件地址预览
    -  2026-10-10：数据量展示拼接单位字典 data_volume_unit
    -  2026-10-10：异议记录异议人改用 nickName，异议说明使用 objectionText
    -  2026-10-12：地域范围详情兼容区划编码与历史名称路径
    -  2026-10-10：详情申请人名称改为登记单位
    -  2026-10-15：待受让方处理（property_status=9）单独展示字典文案，不进入审核步骤
  修改人：        沈鑫
    -  2026-11-09：三处「时域范围」改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），删除本地 timeScopeText 拼接
    -  2026-11-24：主状态与两处异议状态改用字典 dict-tag 渲染（property_status / objection_status），删除 getObjectionStatusMeta 本地映射与「作废」中文关键词兜底；恢复 propertyStatusLabel 文案函数（区块标题 / 流程步骤标题仍需字典文案转换）
    -  2026-12-17：申请信息「权利配置说明」下方新增「附件」行，回显 fileJson 文件列表（el-link 点击走 FileViewer 预览，样式对齐其他详情页附件）
-->
<template>
  <div v-loading="loading" class="detail-page-body">
    <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 goBack） -->
    <BackBar @click="goBack" />
    <div class="detail-card">
      <!-- 流程步骤 -->
      <div class="detail-section">
        <div class="process-steps">
          <el-steps :active="activeProcessStep" align-center finish-status="success">
            <el-step v-for="step in processSteps" :key="step.key" :title="step.title" :description="step.time || undefined" />
          </el-steps>
        </div>
      </div>

      <!-- 申请信息：所有登记类型都展示 -->
      <div class="section-title">申请信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">申请编号：</span>
              <span class="info-value">{{ detail.propertyNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据名称：</span>
              <span class="info-value">{{ detail.dataName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据概述：</span>
              <span class="info-value">{{ detail.dataText || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <dict-tag v-if="propertyStatus" :options="property_status" :value="propertyStatus" />
              <span v-else class="info-value">无</span>
            </div>
            <div class="info-item">
              <span class="info-label">所属行业：</span>
              <span class="info-value">{{ detail.industryText || industryLabel(detail.industryCode) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据来源：</span>
              <span class="info-value">{{ detail.dataSourceText || dataSourceLabel(detail.dataSource) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">地域范围：</span>
              <span class="info-value">{{ areaScopeText(detail.geographicalScopeDetail, detail.geographicalScope) }}</span>
            </div>
            <!-- 时域范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
            <div class="info-item">
              <span class="info-label">时域范围：</span>
              <span class="info-value"><TimeRangeText :start="detail.startTime ?? ''" :end="detail.endTime ?? ''" placeholder="无" /></span>
            </div>
            <div class="info-item">
              <span class="info-label">更新频率：</span>
              <span class="info-value">{{ detail.updateFrequencyText || updateFrequencyLabel(detail.updateFrequency) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据量：</span>
              <span class="info-value">{{
                formatDataVolume(detail.dataVolume, detail.dataVolumeUnitText || dataVolumeUnitLabel(detail.dataVolumeUnit))
              }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据形态：</span>
              <span class="info-value">{{ detail.dataFormat || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.createTime || '无' }}</span>
            </div>
            <div class="info-item full-item">
              <span class="info-label">限制说明：</span>
              <span class="info-value">{{ detail.limitScope || '无' }}</span>
            </div>
            <div class="info-item full-item">
              <span class="info-label">权利配置说明：</span>
              <span class="info-value">{{ detail.powerText || '无' }}</span>
            </div>
            <!-- 附件：申请信息常驻行，回显 fileJson（el-link 点击走 FileViewer 预览，样式对齐其他详情页证明材料） -->
            <div class="info-item full-item file-item file-item-block">
              <span class="info-label">附件：</span>
              <template v-if="attachmentFiles.length">
                <el-link
                  v-for="(file, idx) in attachmentFiles"
                  :key="`attachment-${file.ossId || file.name}-${idx}`"
                  type="primary"
                  :underline="false"
                  :style="{ marginLeft: idx === 0 ? '4px' : '0' }"
                  @click="handlePreviewChangeProofFile(file)"
                >
                  <el-icon><Document /></el-icon>
                  {{ file.name || '无' }}
                </el-link>
              </template>
              <span v-else>无</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 转让登记：registration_type = 1 -->
      <template v-if="isRegType('1')">
        <div class="section-title">{{ registrationTypeLabel('1') }}</div>
        <div class="detail-section">
          <TransferDetail :detail="detail" />
        </div>
      </template>

      <!-- 变更登记：registration_type = 2 -->
      <template v-else-if="isRegType('2')">
        <div class="section-title">{{ registrationTypeLabel('2') }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="sub-section-title">申请人信息</div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">登记单位：</span>
                <span class="info-value">{{ detail.applicantName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">申请人类型：</span>
                <span class="info-value">{{ orgTypeLabel(detail.applicantType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">证件号码：</span>
                <span class="info-value">{{ detail.applicantCertNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detail.applicantContactName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系电话：</span>
                <span class="info-value">{{ detail.applicantPhone || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系地址：</span>
                <span class="info-value">{{ detail.applicantAddress || '无' }}</span>
              </div>
            </div>
            <div class="change-info-panel change-info-panel--before">
              <div class="sub-section-title">变更前信息</div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">数据名称：</span>
                  <span class="info-value">{{ detail.latestChange?.dataName || '无' }}</span>
                </div>
                <div class="info-item wide-item">
                  <span class="info-label">数据概述：</span>
                  <span class="info-value">{{ detail.latestChange?.dataText || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">所属行业：</span>
                  <span class="info-value">{{ detail.latestChange?.industryText || industryLabel(detail.latestChange?.industryCode) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据来源：</span>
                  <span class="info-value">{{ detail.latestChange?.dataSourceText || dataSourceLabel(detail.latestChange?.dataSource) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">地域范围：</span>
                  <span class="info-value">{{
                    areaScopeText(detail.latestChange?.geographicalScopeDetail, detail.latestChange?.geographicalScope)
                  }}</span>
                </div>
                <!-- 时域范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                <div class="info-item">
                  <span class="info-label">时域范围：</span>
                  <span class="info-value"
                    ><TimeRangeText :start="detail.latestChange?.startTime ?? ''" :end="detail.latestChange?.endTime ?? ''" placeholder="无"
                  /></span>
                </div>
                <div class="info-item">
                  <span class="info-label">更新频率：</span>
                  <span class="info-value">{{
                    detail.latestChange?.updateFrequencyText || updateFrequencyLabel(detail.latestChange?.updateFrequency)
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据量：</span>
                  <span class="info-value">{{
                    formatDataVolume(
                      detail.latestChange?.dataVolume,
                      detail.latestChange?.dataVolumeUnitText || dataVolumeUnitLabel(detail.latestChange?.dataVolumeUnit)
                    )
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据形态：</span>
                  <span class="info-value">{{ detail.latestChange?.dataFormat || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">提交时间：</span>
                  <span class="info-value">{{ detail.latestChange?.createTime || '无' }}</span>
                </div>
                <div class="info-item full-item">
                  <span class="info-label">限制说明：</span>
                  <span class="info-value">{{ detail.latestChange?.limitScope || '无' }}</span>
                </div>
                <div class="info-item full-item">
                  <span class="info-label">权利配置说明：</span>
                  <span class="info-value">{{ detail.latestChange?.powerText || '无' }}</span>
                </div>
              </div>
            </div>

            <div class="change-info-panel change-info-panel--after">
              <div class="sub-section-title">变更后信息</div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">数据名称：</span>
                  <span class="info-value">{{ detail.dataName || '无' }}</span>
                </div>
                <div class="info-item wide-item">
                  <span class="info-label">数据概述：</span>
                  <span class="info-value">{{ detail.dataText || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">所属行业：</span>
                  <span class="info-value">{{ detail.industryText || industryLabel(detail.industryCode) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据来源：</span>
                  <span class="info-value">{{ detail.dataSourceText || dataSourceLabel(detail.dataSource) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">地域范围：</span>
                  <span class="info-value">{{ areaScopeText(detail.geographicalScopeDetail, detail.geographicalScope) }}</span>
                </div>
                <!-- 时域范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                <div class="info-item">
                  <span class="info-label">时域范围：</span>
                  <span class="info-value"><TimeRangeText :start="detail.startTime ?? ''" :end="detail.endTime ?? ''" placeholder="无" /></span>
                </div>
                <div class="info-item">
                  <span class="info-label">更新频率：</span>
                  <span class="info-value">{{ detail.updateFrequencyText || updateFrequencyLabel(detail.updateFrequency) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据量：</span>
                  <span class="info-value">{{
                    formatDataVolume(detail.dataVolume, detail.dataVolumeUnitText || dataVolumeUnitLabel(detail.dataVolumeUnit))
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据形态：</span>
                  <span class="info-value">{{ detail.dataFormat || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">提交时间：</span>
                  <span class="info-value">{{ detail.createTime || '无' }}</span>
                </div>
                <div class="info-item full-item">
                  <span class="info-label">限制说明：</span>
                  <span class="info-value">{{ detail.limitScope || '无' }}</span>
                </div>
                <div class="info-item full-item">
                  <span class="info-label">权利配置说明：</span>
                  <span class="info-value">{{ detail.powerText || '无' }}</span>
                </div>
              </div>
            </div>

            <div class="change-info-panel">
              <div class="sub-section-title">证明文件</div>
              <div class="proof-file-list">
                <template v-if="changeProofFiles.length">
                  <el-link
                    v-for="(file, idx) in changeProofFiles"
                    :key="`change-proof-${file.ossId || file.name}-${idx}`"
                    type="primary"
                    :underline="false"
                    @click="handlePreviewChangeProofFile(file)"
                  >
                    <el-icon><Document /></el-icon>
                    {{ file.name || '无' }}
                  </el-link>
                </template>
                <span v-else>无</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 注销登记：registration_type = 4 -->
      <template v-else-if="isRegType('4')">
        <div class="section-title">{{ registrationTypeLabel('4') }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="sub-section-title">注销信息</div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">登记单位：</span>
                <span class="info-value">{{ detail.applicantName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">申请人类型：</span>
                <span class="info-value">{{ orgTypeLabel(detail.applicantType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">证件号码：</span>
                <span class="info-value">{{ detail.applicantCertNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系电话：</span>
                <span class="info-value">{{ detail.applicantPhone || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系地址：</span>
                <span class="info-value">{{ detail.applicantAddress || '无' }}</span>
              </div>
              <div class="info-item full-item">
                <span class="info-label">注销事由：</span>
                <span class="info-value">{{ detail.logoutRemark || detail.remark || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 续期登记：registration_type = 3 -->
      <template v-else-if="isRegType('3')">
        <div class="section-title">{{ registrationTypeLabel('3') }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="sub-section-title">续期信息</div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">登记单位：</span>
                <span class="info-value">{{ detail.applicantName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">申请人类型：</span>
                <span class="info-value">{{ orgTypeLabel(detail.applicantType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">证件号码：</span>
                <span class="info-value">{{ detail.applicantCertNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detail.applicantContactName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系电话：</span>
                <span class="info-value">{{ detail.applicantPhone || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系地址：</span>
                <span class="info-value">{{ detail.applicantAddress || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">申请续期日期：</span>
                <span class="info-value">{{ formatRenewTime(detail.renewTime) }}</span>
              </div>
              <div class="info-item full-item">
                <span class="info-label">续期事由：</span>
                <span class="info-value">{{ detail.renewalRemark || detail.remark || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 已颁证：property_status = 5 -->
      <template v-if="isPropertyStatus('5')">
        <div class="section-title">证书信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">证书编号：</span>
                <span class="info-value">{{ certificateInfo.certificateNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">颁证日期：</span>
                <span class="info-value">{{ certificateInfo.certStartTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">有效期至：</span>
                <span class="info-value">{{
                  String(certificateInfo.longTermFlag) === '1' ? certificateInfo.longTermFlagText || '长期有效' : certificateInfo.certEndTime || '无'
                }}</span>
              </div>
              <div class="info-item file-item">
                <span class="info-label">证书文件：</span>
                <el-button v-if="certificateFileName" type="primary" link :loading="certificateActing" @click="handlePreviewCertificate">
                  {{ certificateFileName }}
                </el-button>
                <span v-else class="info-value">无</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 已驳回：property_status = 6 -->
      <template v-if="isPropertyStatus('6')">
        <div class="section-title">驳回信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">驳回时间：</span>
                <span class="info-value">{{ rejectedInfo.updateTime || '无' }}</span>
              </div>
              <div class="info-item wide-item">
                <span class="info-label">驳回原因：</span>
                <span class="info-value">{{ rejectedInfo.message || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">操作人：</span>
                <span class="info-value">{{ rejectedInfo.nickName || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 公示中：property_status = 1 -->
      <template v-if="isPropertyStatus('1')">
        <div class="section-title">{{ propertyStatusLabel('1') }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">公示开始时间：</span>
                <span class="info-value">{{ publicityInfo.startTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">公示结束时间：</span>
                <span class="info-value">{{ publicityInfo.endTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 已作废：property_status = 8 -->
      <template v-if="isInvalidStatus">
        <div class="section-title">{{ propertyStatusLabel('8') }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">作废时间：</span>
                <span class="info-value">{{ statusInfo.updateTime || '无' }}</span>
              </div>
            </div>
            <div class="sub-section-title">异议记录</div>
            <div class="table-panel">
              <el-table v-loading="objectionLoading" :data="objectionRecords" border>
                <el-table-column label="异议人" align="center">
                  <template #default="{ row }">{{ row.nickName || row.objectionName || '无' }}</template>
                </el-table-column>
                <el-table-column label="手机号" align="center">
                  <template #default="{ row }">{{ row.objectionPhone || '无' }}</template>
                </el-table-column>
                <el-table-column label="提交时间" align="center" width="180">
                  <template #default="{ row }">{{ row.createTime || '无' }}</template>
                </el-table-column>
                <el-table-column label="异议说明" align="center" show-overflow-tooltip min-width="200">
                  <template #default="{ row }">{{ formatObjectionDesc(row) }}</template>
                </el-table-column>
                <el-table-column label="状态" align="center" width="140">
                  <template #default="{ row }">
                    <dict-tag :options="objection_status" :value="row.objectionStatus" />
                  </template>
                </el-table-column>
              </el-table>
              <Pagination
                v-show="objectionTotal > 0"
                v-model:page="objectionQuery.pageNum"
                v-model:limit="objectionQuery.pageSize"
                :total="objectionTotal"
                @pagination="loadObjectionRecords"
              />
            </div>
          </div>
        </div>
      </template>

      <!-- 异议处理中：property_status = 2 -->
      <template v-if="isPropertyStatus('2')">
        <div class="section-title">异议记录</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="table-panel">
              <el-table v-loading="objectionLoading" :data="objectionRecords" border>
                <el-table-column type="index" label="序号" align="center" width="80" :index="objectionIndexMethod" />
                <el-table-column label="异议人" align="center">
                  <template #default="{ row }">{{ row.nickName || row.objectionName || '无' }}</template>
                </el-table-column>
                <el-table-column label="手机号" align="center">
                  <template #default="{ row }">{{ row.objectionPhone || '无' }}</template>
                </el-table-column>
                <el-table-column label="提交时间" align="center" width="180">
                  <template #default="{ row }">{{ row.createTime || '无' }}</template>
                </el-table-column>
                <el-table-column label="异议说明" align="center" show-overflow-tooltip min-width="200">
                  <template #default="{ row }">{{ formatObjectionDesc(row) }}</template>
                </el-table-column>
                <el-table-column label="状态" align="center" width="140">
                  <template #default="{ row }">
                    <dict-tag :options="objection_status" :value="row.objectionStatus" />
                  </template>
                </el-table-column>
                <el-table-column label="处理说明" align="center" show-overflow-tooltip min-width="180">
                  <template #default="{ row }">{{ row.handleText || '无' }}</template>
                </el-table-column>
              </el-table>
              <Pagination
                v-show="objectionTotal > 0"
                v-model:page="objectionQuery.pageNum"
                v-model:limit="objectionQuery.pageSize"
                :total="objectionTotal"
                @pagination="loadObjectionRecords"
              />
            </div>
          </div>
        </div>
      </template>

      <!-- 已过期：property_status = 7 -->
      <template v-if="isPropertyStatus('7')">
        <div class="section-title">{{ propertyStatusLabel('7') }}证书</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item file-item">
                <span class="info-label">证书文件：</span>
                <el-button v-if="certificateFileName" type="primary" link :loading="certificateActing" @click="handlePreviewCertificate">
                  {{ certificateFileName }}
                </el-button>
                <span v-else class="info-value">无</span>
              </div>
              <div class="info-item">
                <span class="info-label">过期时间：</span>
                <span class="info-value">{{ certificateInfo.certEndTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 已注销：property_status = 4 -->
      <template v-if="isPropertyStatus('4')">
        <div class="section-title">{{ propertyStatusLabel('4') }}证书</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item file-item">
                <span class="info-label">证书文件：</span>
                <el-button v-if="certificateFileName" type="primary" link :loading="certificateActing" @click="handlePreviewCertificate">
                  {{ certificateFileName }}
                </el-button>
                <span v-else class="info-value">无</span>
              </div>
              <div class="info-item">
                <span class="info-label">吊销时间：</span>
                <span class="info-value">{{ certificateInfo.updateTime || '无' }}</span>
              </div>
              <div class="info-item wide-item">
                <span class="info-label">吊销原因：</span>
                <span class="info-value">{{ certificateInfo.remark || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 已撤回 -->
      <!-- 已撤回：property_status = 3 -->
      <template v-if="isPropertyStatus('3')">
        <div class="section-title">{{ propertyStatusLabel('3') }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">撤回时间：</span>
                <span class="info-value">{{ rejectedInfo.updateTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">操作人：</span>
                <span class="info-value">{{ rejectedInfo.nickName || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>

  <FileViewer v-model="certificatePreviewVisible" :file-url="certificatePreviewUrl" :file-name="certificateFileName || '登记证书.pdf'" />

  <FileViewer
    v-model="changeProofPreviewVisible"
    :file-url="changeProofPreviewUrl"
    :file-name="changeProofPreviewName"
    :oss-id="changeProofPreviewOssId"
  />
</template>

<script lang="ts" setup name="DataPropertyRegistrationDetail">
import { computed, getCurrentInstance, onActivated, onMounted, onUnmounted, reactive, ref, toRefs, watch } from 'vue';
import { Document } from '@element-plus/icons-vue';
import Pagination from '@/components/Pagination/index.vue';
import FileViewer from '@/components/FileViewer/index.vue';
import { TimeRangeText } from '@trustspace/components';
import TransferDetail from './components/transferDetail.vue';
import { BackBar } from '@trustspace/components';
import {
  getDataPropertyCertificateDetail,
  getDataPropertyInfo,
  getDataPropertyRejectedDetail,
  getDataPropertyStatusInfo,
  resolveDataPropertyTransVo,
  type CertificateDetailResult,
  type CertificateDetailVo,
  type DataPropertyInfoResult,
  type DataPropertyRejectedDetailResult,
  type DataPropertyRejectedVo,
  type DataPropertyStatusInfoResult,
  type DataPropertyStatusInfoVo,
  type DataPropertyVo
} from '@/api/dataProperty/registration';
import {
  formatObjectionDesc,
  getPublicityDetail,
  listPublicityObjection,
  type PublicityDetailResult,
  type PublicityDetailVo,
  type PublicityObjectionListResult,
  type PublicityObjectionPageVo
} from '@/api/dataProperty/publicManage';
import { createCertificatePdfObjectUrl } from '@/utils/certificateDownload';
import { resolveOssEchoFiles } from '@/api/dataProperty/oss';
import { formatDataVolume } from './constants';
import { formatAreaScope, loadAreaTree, type AreaTreeNode } from '@/api/system/area';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：登记类型 / 行业 / 数据来源 / 更新频率 / 产权状态 / 异议状态 / 主体类型 / 数据量单位 */
const { registration_type, trade_industry_cat, data_source, update_frequency, property_status, objection_status, dt_org_type, data_volume_unit } =
  toRefs<any>(
    proxy?.useDict(
      'registration_type',
      'trade_industry_cat',
      'data_source',
      'update_frequency',
      'property_status',
      'objection_status',
      'dt_org_type',
      'data_volume_unit'
    )
  );
const loading = ref(false);
/** 证书预览请求中 */
const certificateActing = ref(false);
const certificatePreviewVisible = ref(false);
const certificatePreviewUrl = ref('');

/** 字典回显（兼容历史中文文案：按 value 未命中时再按 label 匹配） */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const list = dict || [];
  const byValue = list.find((item) => String(item.value) === String(value));
  if (byValue) return byValue.label;
  const byLabel = list.find((item) => item.label === String(value));
  return byLabel?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);
const industryLabel = (value?: string | number) => dictLabel(trade_industry_cat.value, value);
const dataSourceLabel = (value?: string | number) => dictLabel(data_source.value, value);
const updateFrequencyLabel = (value?: string | number) => dictLabel(update_frequency.value, value);
const dataVolumeUnitLabel = (value?: string | number) => dictLabel(data_volume_unit.value, value);
const orgTypeLabel = (value?: string | number) => dictLabel(dt_org_type.value, value);
/** 产权状态文案（property_status）：仅用于区块标题 / 流程步骤标题等文案转换，状态标签渲染走 dict-tag */
const propertyStatusLabel = (value?: string | number) => dictLabel(property_status.value, value);

/** 详情：接口直绑 */
const detail = reactive<DataPropertyVo>({
  registrationType: resolveRegistrationTypeCode()
});

/** 流程状态 */
const statusInfo = reactive<DataPropertyStatusInfoVo>({});

/** 证书关联信息 */
const certificateInfo = reactive<CertificateDetailVo>({});

/** 已驳回 / 已撤回关联信息 */
const rejectedInfo = reactive<DataPropertyRejectedVo>({});

/** 公示详情信息（公示中） */
const publicityInfo = reactive<PublicityDetailVo>({});

/** 异议记录（公示管理异议分页） */
const objectionRecords = ref<PublicityObjectionPageVo[]>([]);
const objectionTotal = ref(0);
const objectionLoading = ref(false);
const objectionQuery = reactive({
  pageNum: 1,
  pageSize: 10
});

// 时域范围改由模板中 TimeRangeText 直接渲染（detail.startTime / detail.endTime），不再本地拼接

/** 从文件地址解析文件名 */
const getFileName = (url?: string) => {
  if (!url) return '';
  const segments = url.split('/');
  return segments[segments.length - 1] || url;
};

/** 解析路由中的登记类型编码 */
function resolveRegistrationTypeCode() {
  const queryType = route.query.registrationType as string | undefined;
  if (!queryType) return '0';
  return String(queryType);
}

/** 获取路由中的产权 ID */
const getPropertyId = () => (route.params.id as string) || '';

/** 当前产权状态编码（property_status） */
const propertyStatus = computed(() => {
  if (statusInfo.propertyStatus != null && statusInfo.propertyStatus !== '') {
    return String(statusInfo.propertyStatus);
  }
  if (detail.propertyStatus != null && detail.propertyStatus !== '') {
    return String(detail.propertyStatus);
  }
  const queryStatus = route.query.status as string | undefined;
  if (queryStatus && /^[0-8]$/.test(queryStatus)) return queryStatus;
  return '';
});

/** 登记类型是否匹配字典键值 */
const isRegType = (code: string) => String(detail.registrationType ?? '') === code;

/** 产权状态是否匹配字典键值 */
const isPropertyStatus = (code: string) => propertyStatus.value === code;

/** 变更登记证明文件 */
const changeProofFiles = computed(() => resolveOssEchoFiles(detail));

/** 申请信息附件：主表 fileJson 回显文件列表（与变更登记证明文件同源，共用预览通道） */
const attachmentFiles = computed(() => resolveOssEchoFiles(detail));

const CHANGE_PREVIEWABLE_EXTS = ['pdf', 'xls', 'xlsx', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
const changeProofPreviewVisible = ref(false);
const changeProofPreviewUrl = ref('');
const changeProofPreviewName = ref('');
const changeProofPreviewOssId = ref<string | number>('');

const getChangeProofFileExtension = (url?: string) => {
  if (!url) return '';
  const pureUrl = url.split('?')[0];
  const match = pureUrl.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : '';
};

const canPreviewChangeProofFile = (url?: string) => CHANGE_PREVIEWABLE_EXTS.includes(getChangeProofFileExtension(url));

/** 预览变更证明文件 */
const handlePreviewChangeProofFile = (file: { name?: string; url?: string; ossId?: string }) => {
  if (!file.url && !file.ossId) return;
  changeProofPreviewName.value = file.name || '';
  changeProofPreviewOssId.value = file.ossId || '';
  changeProofPreviewUrl.value = file.url || '';
  if (file.url && !file.ossId && !canPreviewChangeProofFile(file.url)) {
    window.open(file.url, '_blank', 'noopener,noreferrer');
    return;
  }
  changeProofPreviewVisible.value = true;
};

/** 已作废：property_status = 8，兼容 query.status=invalid */
const isInvalidStatus = computed(() => propertyStatus.value === '8' || route.query.status === 'invalid');

/** 续期时间展示 */
const formatRenewTime = (value?: string) => {
  if (!value) return '无';
  return value.slice(0, 10);
};

/** 证书文件 URL（优先证书详情接口，兼容旧字段） */
const certificateFileUrl = computed(() => certificateInfo.fileUrl || detail.fileUrl || '');

/**
 * 转让记录 ID：证书详情 / 登记详情 / 转让 VO 均可能返回，优先证书详情
 */
const propertyTransId = computed(() => {
  const fromCert = certificateInfo.propertyTransId;
  if (fromCert !== undefined && fromCert !== null && fromCert !== '') return fromCert;
  const fromDetail = detail.propertyTransId;
  if (fromDetail !== undefined && fromDetail !== null && fromDetail !== '') return fromDetail;
  const fromTrans = resolveDataPropertyTransVo(detail.dataPropertyTransVo).propertyTransId;
  if (fromTrans !== undefined && fromTrans !== null && fromTrans !== '') return fromTrans;
  return undefined;
});

/** 是否可预览证书（以 propertyTransId 为准） */
const canOperateCertificate = computed(() => propertyTransId.value !== undefined && propertyTransId.value !== null && propertyTransId.value !== '');

/** 证书文件名 */
const certificateFileName = computed(() => {
  if (!canOperateCertificate.value && !certificateFileUrl.value) return '';
  const name = getFileName(certificateFileUrl.value);
  if (name) return name;
  if (certificateInfo.certificateNo) return `${certificateInfo.certificateNo}.pdf`;
  return '登记证书.pdf';
});

/** 释放预览 objectURL */
const revokeCertificatePreviewUrl = () => {
  if (certificatePreviewUrl.value) {
    URL.revokeObjectURL(certificatePreviewUrl.value);
    certificatePreviewUrl.value = '';
  }
};

watch(certificatePreviewVisible, (visible) => {
  if (!visible) {
    revokeCertificatePreviewUrl();
  }
});

/**
 * 流程步骤（按 property_status）：
 * - 无公示时不渲染「公示期」
 * - 驳回 / 撤回在对应节点结束
 * - 待受让方处理单独展示字典文案，不进入审核
 * - 已颁证 / 已注销 / 已过期 / 已作废 才追加终态步
 */
const processSteps = computed(() => {
  const status = propertyStatus.value || '0';
  const steps: Array<{ key: string; title: string; time?: string }> = [
    { key: 'submit', title: '提交申请', time: statusInfo.submitTime || undefined }
  ];

  // 已撤回
  if (status === '3') {
    steps.push({
      key: 'terminal',
      title: propertyStatusLabel('3'),
      time: rejectedInfo.updateTime || statusInfo.approveTime || statusInfo.approveEndTime || undefined
    });
    return steps;
  }

  // 已驳回
  if (status === '6') {
    steps.push({
      key: 'audit',
      title: propertyStatusLabel('6'),
      time: rejectedInfo.updateTime || statusInfo.approveTime || undefined
    });
    return steps;
  }

  // 待受让方处理：提交之后、审核之前
  if (status === '9') {
    steps.push({
      key: 'transferee',
      title: propertyStatusLabel('9')
    });
    return steps;
  }

  steps.push({
    key: 'audit',
    title: '审核通过',
    time: statusInfo.approveTime || undefined
  });

  const showPublicity = !!statusInfo.publicityStartTime || status === '1' || status === '2';
  if (showPublicity) {
    steps.push({
      key: 'publicity',
      title: status === '2' ? propertyStatusLabel('2') : '公示期',
      time: statusInfo.publicityStartTime || undefined
    });
  }

  if (isInvalidStatus.value || status === '8') {
    steps.push({
      key: 'terminal',
      title: propertyStatusLabel('8'),
      time: statusInfo.approveEndTime || statusInfo.approveTime || undefined
    });
    return steps;
  }

  const terminalCodes = ['4', '5', '7'];
  if (terminalCodes.includes(status)) {
    steps.push({
      key: 'terminal',
      title: propertyStatusLabel(status),
      time: statusInfo.approveEndTime || statusInfo.approveTime || undefined
    });
  }

  return steps;
});

/** el-steps：index < active 为完成；active === steps.length 时全部完成 */
const activeProcessStep = computed(() => {
  const status = propertyStatus.value || '0';
  const steps = processSteps.value;
  const len = steps.length;

  if (isInvalidStatus.value || ['3', '4', '5', '6', '7', '8'].includes(status)) {
    return len;
  }

  if (status === '9') {
    const transfereeIndex = steps.findIndex((item) => item.key === 'transferee');
    return transfereeIndex >= 0 ? transfereeIndex : 1;
  }

  if (status === '0') {
    const auditIndex = steps.findIndex((item) => item.key === 'audit');
    return auditIndex >= 0 ? auditIndex : 1;
  }

  if (status === '1' || status === '2') {
    const publicityIndex = steps.findIndex((item) => item.key === 'publicity');
    return publicityIndex >= 0 ? publicityIndex : Math.max(len - 1, 0);
  }

  return 1;
});

const objectionIndexMethod = (index: number) => {
  return (objectionQuery.pageNum - 1) * objectionQuery.pageSize + index + 1;
};

/** 是否需要加载异议列表（已作废 / 异议处理中） */
const needObjectionList = computed(() => isInvalidStatus.value || propertyStatus.value === '2');

/** 加载异议记录分页 */
const loadObjectionRecords = async () => {
  const propertyId = getPropertyId();
  if (!propertyId || !needObjectionList.value) {
    objectionRecords.value = [];
    objectionTotal.value = 0;
    return;
  }

  objectionLoading.value = true;
  try {
    const res = (await listPublicityObjection({
      propertyId,
      // 已作废：仅查已审定(有效)；异议处理中：查全部
      ...(isInvalidStatus.value ? { objectionStatus: '2' } : {}),
      pageNum: objectionQuery.pageNum,
      pageSize: objectionQuery.pageSize
    })) as unknown as PublicityObjectionListResult;
    objectionRecords.value = res.rows ?? [];
    objectionTotal.value = res.total ?? 0;
  } catch (err) {
    console.error('异议记录请求失败：', err);
    objectionRecords.value = [];
    objectionTotal.value = 0;
  } finally {
    objectionLoading.value = false;
  }
};

/** 加载登记详情 */
const loadDetailInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;

  const res = (await getDataPropertyInfo({
    propertyId,
    registrationType: resolveRegistrationTypeCode()
  })) as unknown as DataPropertyInfoResult;

  if (res.data) {
    Object.assign(detail, res.data);
  }
};

/** 加载流程状态信息 */
const loadStatusInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;

  const res = (await getDataPropertyStatusInfo({ propertyId })) as unknown as DataPropertyStatusInfoResult;

  if (res.data) {
    Object.assign(statusInfo, res.data);
  }
};

/** 加载证书关联信息（已颁证 / 已过期 / 已注销） */
const loadCertificateInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;
  // 接口约定：propertyStatus=5(已颁证)、7(已过期)、4(已注销) 时返回关联数据
  if (!['4', '5', '7'].includes(propertyStatus.value)) return;

  try {
    const res = (await getDataPropertyCertificateDetail({ propertyId })) as unknown as CertificateDetailResult;
    if (res.data) {
      Object.assign(certificateInfo, res.data);
    }
  } catch (err) {
    console.warn('证书详情暂无数据：', err);
  }
};

/** 加载公示详情（公示中） */
const loadPublicityInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;
  if (propertyStatus.value !== '1') return;

  try {
    const res = (await getPublicityDetail({ propertyId })) as unknown as PublicityDetailResult;
    if (res.data) {
      Object.assign(publicityInfo, res.data);
    }
  } catch (err) {
    console.warn('公示详情暂无数据：', err);
  }
};

/** 加载已驳回 / 已撤回关联信息 */
const loadRejectedInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;
  if (!['3', '6'].includes(propertyStatus.value)) return;

  try {
    const res = (await getDataPropertyRejectedDetail({
      propertyId,
      propertyStatus: propertyStatus.value
    })) as unknown as DataPropertyRejectedDetailResult;
    if (res.data) {
      Object.assign(rejectedInfo, res.data);
    }
  } catch (err) {
    console.warn('驳回/撤回详情暂无数据：', err);
  }
};

/** 并行加载详情与状态 */
const getDetail = async () => {
  if (!getPropertyId()) return;

  loading.value = true;
  try {
    await Promise.all([loadDetailInfo(), loadStatusInfo()]);
    await Promise.all([loadCertificateInfo(), loadPublicityInfo(), loadObjectionRecords(), loadRejectedInfo()]);
  } catch (err) {
    console.error('详情请求失败：', err);
  } finally {
    loading.value = false;
  }
};

/** 返回上一页 */
const goBack = () => {
  router.back();
};

/** 点击文件名：优先按转让记录拉 PDF；没有 ID 时用证书文件地址预览 */
const handlePreviewCertificate = async () => {
  if (certificateActing.value) return;
  certificateActing.value = true;
  try {
    revokeCertificatePreviewUrl();
    if (canOperateCertificate.value) {
      const url = await createCertificatePdfObjectUrl(propertyTransId.value);
      if (!url) return;
      certificatePreviewUrl.value = url;
    } else if (certificateFileUrl.value) {
      certificatePreviewUrl.value = certificateFileUrl.value;
    } else {
      return;
    }
    certificatePreviewVisible.value = true;
  } finally {
    certificateActing.value = false;
  }
};

const areaTree = ref<AreaTreeNode[]>([]);

/** 地域范围：优先展示后端组装的中文，没有时再按编码翻译 */
const areaScopeText = (detailText?: string, code?: string) => {
  const text = (detailText ?? '').trim();
  if (text) return text;
  return formatAreaScope(code, areaTree.value) || '无';
};

/** 已有区划树则复用；上次失败则重新请求 */
const ensureAreaTree = () => {
  if (areaTree.value.length) return;
  loadAreaTree()
    .then((tree) => {
      areaTree.value = tree;
    })
    .catch(() => {
      areaTree.value = [];
    });
};

onMounted(() => {
  ensureAreaTree();
  getDetail();
});

onActivated(ensureAreaTree);

onUnmounted(() => {
  revokeCertificatePreviewUrl();
});
</script>

<style lang="scss" scoped>
// full-item / file-item / proof-file-list 已抽至全局 index.scss（.detail-page-body），此处仅保留页面特有样式
.change-info-panel {
  margin-top: 16px;
  padding: 16px 12px 4px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;

  &--before {
    border-color: #177fff;
  }

  &--after {
    border-color: #dcdfe6;
  }
}

.table-panel {
  margin-top: 12px;
}
</style>
