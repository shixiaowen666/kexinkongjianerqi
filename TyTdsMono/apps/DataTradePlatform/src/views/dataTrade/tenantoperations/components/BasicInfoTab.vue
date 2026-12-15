<!--
  标题：      BasicInfoTab.vue
  功能：      租户详情-基本信息
  说明：      根据主体类型分发企业/个人基本信息模板
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      拆分企业与个人基本信息模板
-->
<template>
  <!-- 主体类别为企业时展示企业信息，否则展示个人信息。 -->
  <BasicInfoCompany v-if="detail.subjectCategory === '1'" :detail="detail" />
  <BasicInfoPerson v-else :detail="detail" />
</template>

<script lang="ts" setup name="BasicInfoTab">
import type { TenantOperationDetailVo } from '@/api/dataTrade/tenantOperations';
import BasicInfoCompany from './BasicInfoCompany.vue';
import BasicInfoPerson from './BasicInfoPerson.vue';

// 详情数据由父级统一加载，当前组件只负责按主体类型选择展示模板。
defineProps<{
  detail: TenantOperationDetailVo;
}>();
</script>
