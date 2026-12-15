<!--
  标题：      approvalDetail.vue
  功能：      数据产权审批详情
  说明：      展示登记详情与流程状态；审批模式下可进行通过/驳回
  当前版本：   1.7
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：审批详情与审批操作初版
  修改人：        周鹤松
    -  2026-06-30：优化审批通过提示窗样式
  修改人：        杨一良
    -  2026-07-13：按原型调整申请信息、产权信息及登记类型字段
    -  2026-07-15：补充转让登记展示
    -  2026-07-20：接入详情与状态接口
  修改人：        杨一良
    -  2026-07-21：数据产权审批接口联调（列表/详情/通过/驳回）；流程步骤按状态动态展示
    -  2026-07-27：审核通过弹窗设置公示项；通过/驳回接入 completeTask / backProcess
    -  2026-07-28：详情展示与状态判断对齐系统字典（registration_type / instance_status / property_status 等）
    -  2026-08-18：续期信息展示对接 renewTime
    -  2026-08-18：转让登记详情对接 dataPropertyTransVo，按原型补齐字段与证明文件
    -  2026-08-20：变更登记详情纠正：latestChange 为变更前，根对象为变更后
    -  2026-09-01：申请人类型回显改用字典 dt_org_type；申请人信息/产权信息常驻，类型区块对齐登记详情；审批不展示状态
    -  2026-09-01：变更登记补齐证明文件回显（转让证明文件已由 TransferDetail 承载）
    -  2026-09-01：详情入口恢复已驳回 / 已撤回状态展示；审批入口仍不展示
    -  2026-09-02：审批通过弹窗公示项对所有登记类型开放
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
    -  2026-10-10：数据量展示拼接单位字典 data_volume_unit
    -  2026-10-12：地域范围详情兼容区划编码与历史名称路径
    -  2026-10-10：详情申请人名称改为登记单位
    -  2026-10-15：待受让方处理（property_status=9）单独展示字典文案，不进入审核步骤
  修改人：        沈鑫
    -  2026-11-09：三处「时域范围」改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），删除本地 timeScopeText 拼接
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  -  2026-11-24：isRejectedStatus/isWithdrawnStatus 删除「驳回/撤回」中文关键词兜底，仅按 propertyStatus/instanceStatus 码值判断；产权信息「状态」行改用字典 property_status 渲染（dict-tag，取 propertyStatusCode 码值，不再直出 xxxStatusText）
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <div class="detail-page">
        <!-- 返回头部：公共 BackBar（统一样式，标题沿用 isAuditMode 动态，点击逻辑沿用 goBack） -->
        <BackBar @click="goBack" />
        <div class="detail-card">
          <!-- 流程状态：仅非审批模式展示 -->
          <div v-if="!isAuditMode" class="detail-section">
            <div class="process-steps">
              <el-steps :active="activeProcessStep" align-center finish-status="success">
                <el-step v-for="step in processSteps" :key="step.key" :title="step.title" :description="step.time || undefined" />
              </el-steps>
            </div>
          </div>

          <!-- 申请信息：所有登记类型常驻（按审批原型） -->
          <div class="section-title">申请信息</div>
          <div class="detail-section">
            <div class="info-panel">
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
                  <span class="info-label">提交时间：</span>
                  <span class="info-value">{{ detail.createTime || '无' }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 产权信息：所有登记类型常驻（按审批原型） -->
          <div class="section-title">产权信息</div>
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
                  <dict-tag v-if="propertyStatusCode" :options="property_status" :value="propertyStatusCode" />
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
                <div class="info-item full-item">
                  <span class="info-label">限制范围：</span>
                  <span class="info-value">{{ detail.limitScope || '无' }}</span>
                </div>
                <div class="info-item full-item">
                  <span class="info-label">权利配置说明：</span>
                  <span class="info-value">{{ detail.powerText || '无' }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 转让登记：registration_type = 1（与登记详情一致） -->
          <template v-if="isRegType('1')">
            <div class="section-title">{{ registrationTypeLabel('1') }}</div>
            <div class="detail-section">
              <TransferDetail :detail="detail" />
            </div>
          </template>

          <!-- 变更登记：registration_type = 2（整段照抄登记详情） -->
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
                        @click="handlePreviewProofFile(file)"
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

          <!-- 注销登记：registration_type = 4（整段照抄登记详情） -->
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

          <!-- 续期登记：registration_type = 3（整段照抄登记详情） -->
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

          <!-- 详情入口：仅展示已驳回 / 已撤回；审批入口不展示 -->
          <template v-if="!isAuditMode && isRejectedStatus">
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

          <template v-if="!isAuditMode && isWithdrawnStatus">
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
    </div>

    <div v-if="isAuditMode" class="detail-page-footer">
      <div class="audit-actions">
        <el-button plain class="reject-btn" :loading="submitting" @click="openRejectDialog">驳回</el-button>
        <el-button type="primary" :loading="submitting" @click="openApproveDialog">通过</el-button>
      </div>
    </div>

    <el-dialog
      v-model="approveDialogVisible"
      title="审批通过"
      width="480px"
      append-to-body
      destroy-on-close
      class="approval-action-dialog"
      @closed="resetApproveDialog"
    >
      <el-form label-width="200px" class="approval-dialog-form">
        <el-form-item label="是否需要公示：">
          <el-switch v-model="approveForm.needPublicity" />
        </el-form-item>
        <el-form-item label="公示天数：">
          <el-input-number v-model="approveForm.publicityDays" :min="1" :max="365" :disabled="!approveForm.needPublicity" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" plain @click="approveDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmApprove">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="rejectDialogVisible"
      title="驳回"
      width="480px"
      append-to-body
      destroy-on-close
      class="approval-action-dialog"
      @closed="resetRejectDialog"
    >
      <el-form ref="rejectFormRef" :model="rejectForm" :rules="rejectRules" label-position="top" class="approval-dialog-form">
        <el-form-item label="驳回原因" prop="rejectReason" required>
          <el-input v-model="rejectForm.rejectReason" type="textarea" :rows="4" placeholder="请输入驳回原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" plain @click="rejectDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmReject">确定</el-button>
      </template>
    </el-dialog>

    <FileViewer v-model="proofPreviewVisible" :file-url="proofPreviewUrl" :file-name="proofPreviewName" :oss-id="proofPreviewOssId" />
  </div>
</template>

<script lang="ts" setup name="DataPropertyApprovalDetail">
import { computed, getCurrentInstance, onActivated, onMounted, reactive, ref, toRefs } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { approveDataProperty, rejectDataProperty } from '@/api/dataProperty/approval';
import { Document } from '@element-plus/icons-vue';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import TransferDetail from '../registration/components/transferDetail.vue';
import { resolveOssEchoFiles } from '@/api/dataProperty/oss';
import { formatDataVolume } from '../registration/constants';
import { formatAreaScope, loadAreaTree, type AreaTreeNode } from '@/api/system/area';
import {
  getDataPropertyInfo,
  getDataPropertyRejectedDetail,
  getDataPropertyStatusInfo,
  type DataPropertyInfoResult,
  type DataPropertyRejectedDetailResult,
  type DataPropertyRejectedVo,
  type DataPropertyStatusInfoResult,
  type DataPropertyStatusInfoVo,
  type DataPropertyVo
} from '@/api/dataProperty/registration';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：登记类型 / 审批状态 / 产权状态 / 行业 / 数据来源 / 更新频率 / 主体类型 / 数据量单位 */
const { registration_type, instance_status, property_status, trade_industry_cat, data_source, update_frequency, dt_org_type, data_volume_unit } =
  toRefs<any>(
    proxy?.useDict(
      'registration_type',
      'instance_status',
      'property_status',
      'trade_industry_cat',
      'data_source',
      'update_frequency',
      'dt_org_type',
      'data_volume_unit'
    )
  );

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
const propertyStatusLabel = (value?: string | number) => dictLabel(property_status.value, value);
const instanceStatusLabel = (value?: string | number) => dictLabel(instance_status.value, value);
const orgTypeLabel = (value?: string | number) => dictLabel(dt_org_type.value, value);

// 时域范围改由模板中 TimeRangeText 直接渲染（detail.startTime / detail.endTime），不再本地拼接

/** 续期时间展示 */
const formatRenewTime = (value?: string) => {
  if (!value) return '无';
  return value.slice(0, 10);
};

/** 详情数据 */
const detail = reactive<DataPropertyVo>({
  registrationType: (route.query.registrationType as string) || '0'
});

/** 流程状态数据 */
const statusInfo = reactive<DataPropertyStatusInfoVo>({});

/** 已驳回 / 已撤回关联信息（仅详情入口） */
const rejectedInfo = reactive<DataPropertyRejectedVo>({});

const loading = ref(false);
const submitting = ref(false);
const approveDialogVisible = ref(false);
const rejectDialogVisible = ref(false);
const rejectFormRef = ref<FormInstance>();
const approveForm = reactive({
  needPublicity: false,
  publicityDays: 7
});
const rejectForm = reactive({
  rejectReason: ''
});

const isAuditMode = computed(() => route.query.mode === 'audit');

/** 登记类型是否匹配字典键值 */
const isRegType = (code: string) => String(detail.registrationType ?? '') === code;

/** 变更登记证明文件 */
const changeProofFiles = computed(() => resolveOssEchoFiles(detail));

const PREVIEWABLE_EXTS = ['pdf', 'xls', 'xlsx', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
const proofPreviewVisible = ref(false);
const proofPreviewUrl = ref('');
const proofPreviewName = ref('');
const proofPreviewOssId = ref<string | number>('');

const getFileExtension = (url?: string) => {
  if (!url) return '';
  const pureUrl = url.split('?')[0];
  const match = pureUrl.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : '';
};

const canPreviewFile = (url?: string) => PREVIEWABLE_EXTS.includes(getFileExtension(url));

/** 预览变更证明文件 */
const handlePreviewProofFile = (file: { name?: string; url?: string; ossId?: string }) => {
  if (!file.url && !file.ossId) return;
  proofPreviewName.value = file.name || '';
  proofPreviewOssId.value = file.ossId || '';
  proofPreviewUrl.value = file.url || '';
  if (file.url && !file.ossId && !canPreviewFile(file.url)) {
    window.open(file.url, '_blank', 'noopener,noreferrer');
    return;
  }
  proofPreviewVisible.value = true;
};

const rejectRules: FormRules = {
  rejectReason: [{ required: true, message: '请输入驳回原因', trigger: 'blur' }]
};

const getPropertyId = () => (route.params.id as string) || '';

const getTaskId = () => {
  const taskId = route.query.currentTaskId;
  return taskId != null && taskId !== '' ? String(taskId) : '';
};

const getRegistrationTypeCode = () => {
  return (route.query.registrationType as string) || detail.registrationType || '0';
};

/**
 * 产权状态（property_status）：仅取详情/状态接口，不与 instance_status 混用
 * 0待审批 1公示中 2异议处理中 3已撤回 4已注销 5已颁证 6已驳回 7已过期 8已作废
 */
const propertyStatusCode = computed(() => {
  if (statusInfo.propertyStatus != null && statusInfo.propertyStatus !== '') {
    return String(statusInfo.propertyStatus);
  }
  if (detail.propertyStatus != null && detail.propertyStatus !== '') {
    return String(detail.propertyStatus);
  }
  return '';
});

/**
 * 审批列表 query.status 传的是 instanceStatus：
 * 0待审批 1审批通过 2审批驳回 3已撤回
 */
const instanceStatusCode = computed(() => String(route.query.status ?? ''));

/** 已驳回：property_status=6，或审批 instanceStatus=2 */
const isRejectedStatus = computed(() => propertyStatusCode.value === '6' || instanceStatusCode.value === '2');

/** 已撤回：property_status=3，或审批 instanceStatus=3 */
const isWithdrawnStatus = computed(() => {
  if (isRejectedStatus.value) return false;
  return propertyStatusCode.value === '3' || instanceStatusCode.value === '3';
});

/** 驳回/撤回关联接口入参：统一转成 property_status 3/6 */
const rejectedQueryStatus = computed(() => {
  if (isRejectedStatus.value) return '6';
  if (isWithdrawnStatus.value) return '3';
  return '';
});

/**
 * 流程步骤（按 property_status）：
 * - 无公示时不渲染「公示期」
 * - 驳回 / 撤回在对应节点结束
 * - 待受让方处理单独展示字典文案，不进入审核
 * - 已颁证 / 已注销 / 已过期 / 已作废 才追加终态步
 */
const processSteps = computed(() => {
  const status = propertyStatusCode.value || '0';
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
    title: instanceStatusLabel('1'),
    time: statusInfo.approveTime || undefined
  });

  // 公示中 / 异议处理中，或已有公示时间
  const showPublicity = !!statusInfo.publicityStartTime || status === '1' || status === '2';
  if (showPublicity) {
    steps.push({
      key: 'publicity',
      title: status === '2' ? propertyStatusLabel('2') : '公示期',
      time: statusInfo.publicityStartTime || undefined
    });
  }

  const terminalCodes = ['4', '5', '7', '8'];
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
  const status = propertyStatusCode.value || '0';
  const steps = processSteps.value;
  const len = steps.length;

  // 终态：全部打勾（含已作废）
  if (['3', '4', '5', '6', '7', '8'].includes(status)) {
    return len;
  }

  // 待受让方处理：停在该状态自己的步骤
  if (status === '9') {
    const transfereeIndex = steps.findIndex((item) => item.key === 'transferee');
    return transfereeIndex >= 0 ? transfereeIndex : 1;
  }

  // 待审批：停在「审核」
  if (status === '0') {
    const auditIndex = steps.findIndex((item) => item.key === 'audit');
    return auditIndex >= 0 ? auditIndex : 1;
  }

  // 公示中 / 异议处理中：停在「公示期」
  if (status === '1' || status === '2') {
    const publicityIndex = steps.findIndex((item) => item.key === 'publicity');
    return publicityIndex >= 0 ? publicityIndex : Math.max(len - 1, 0);
  }

  return 1;
});

const loadDetailInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;

  const res = (await getDataPropertyInfo({
    propertyId,
    registrationType: getRegistrationTypeCode()
  })) as unknown as DataPropertyInfoResult;

  if (res.data) {
    Object.assign(detail, res.data);
  }
};

const loadStatusInfo = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;

  const res = (await getDataPropertyStatusInfo({ propertyId })) as unknown as DataPropertyStatusInfoResult;

  if (res.data) {
    Object.assign(statusInfo, res.data);
  }
};

/** 加载已驳回 / 已撤回（仅详情入口） */
const loadRejectedInfo = async () => {
  if (isAuditMode.value) return;
  const propertyId = getPropertyId();
  if (!propertyId) return;
  const status = rejectedQueryStatus.value;
  if (!status) return;

  try {
    const res = (await getDataPropertyRejectedDetail({
      propertyId,
      propertyStatus: status
    })) as unknown as DataPropertyRejectedDetailResult;
    if (res.data) {
      Object.assign(rejectedInfo, res.data);
    }
  } catch (err) {
    console.warn('驳回/撤回详情暂无数据：', err);
  }
};

const getDetail = async () => {
  if (!getPropertyId()) return;

  loading.value = true;
  try {
    await Promise.all([loadDetailInfo(), loadStatusInfo()]);
    await loadRejectedInfo();
  } catch (err) {
    console.error('详情请求失败：', err);
  } finally {
    loading.value = false;
  }
};

const goBack = () => {
  router.back();
};

const resetApproveDialog = () => {
  approveForm.needPublicity = false;
  approveForm.publicityDays = 7;
};

const resetRejectDialog = () => {
  rejectForm.rejectReason = '';
  rejectFormRef.value?.clearValidate();
};

const openApproveDialog = () => {
  if (!getTaskId()) {
    ElMessage.warning('当前没有待办任务，无法审批');
    return;
  }
  approveDialogVisible.value = true;
};

const openRejectDialog = () => {
  if (!getTaskId()) {
    ElMessage.warning('当前没有待办任务，无法审批');
    return;
  }
  rejectDialogVisible.value = true;
};

/** 审批通过：所有登记类型均可传公示相关变量 */
const confirmApprove = async () => {
  const taskId = getTaskId();
  if (!taskId) {
    ElMessage.warning('当前没有待办任务，无法审批');
    return;
  }

  const payload: Parameters<typeof approveDataProperty>[0] = {
    taskId,
    variables: {
      needPublicity: approveForm.needPublicity,
      ...(approveForm.needPublicity ? { publicityDays: approveForm.publicityDays } : {})
    }
  };

  submitting.value = true;
  try {
    await approveDataProperty(payload);
    ElMessage.success('审批通过');
    approveDialogVisible.value = false;
    router.back();
  } catch (err) {
    console.error('审批通过失败：', err);
  } finally {
    submitting.value = false;
  }
};

/** 审批驳回：只传驳回原因，不传公示字段 */
const confirmReject = () => {
  rejectFormRef.value?.validate(async (valid) => {
    if (!valid) return;

    const taskId = getTaskId();
    if (!taskId) {
      ElMessage.warning('当前没有待办任务，无法审批');
      return;
    }

    submitting.value = true;
    try {
      await rejectDataProperty({
        taskId,
        message: rejectForm.rejectReason.trim()
      });
      ElMessage.success('已驳回');
      rejectDialogVisible.value = false;
      router.back();
    } catch (err) {
      console.error('审批驳回失败：', err);
    } finally {
      submitting.value = false;
    }
  });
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
</script>

<style lang="scss" scoped>
.detail-page {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.detail-page-body {
  padding-bottom: 16px;
}

// full-item / proof-file-list 已抽至全局 index.scss（.detail-page-body）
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

.reject-btn {
  border-color: #f56c6c;
  color: #f56c6c;

  &:hover,
  &:focus {
    border-color: #f78989;
    color: #f78989;
    background: #fef0f0;
  }
}

.audit-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.approval-dialog-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item:last-child) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    color: #333;
    font-size: 14px;
    font-weight: 400;
  }
}
</style>
