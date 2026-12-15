# 主体身份认证模块说明

> 页面：`src/views/accountVerification`  
> 接口与类型：`src/api/accountVerification`  
> 工具：`src/utils/accountVerification`  
> 样式：`src/assets/styles/accountVerification`（按需 `@use`，不进全局）  
> 状态：`src/store/modules/subjectIdentity.ts`  
> 路由守卫：`src/permission.ts`、`src/utils/subjectIdentity.ts`

个人 / 企业主体身份认证全流程，包含登录引导、分步表单、文件上传、审批状态展示。

---

## 一、用户流程

```
登录成功
  └─ needsAccountVerification() 为 true
       └─ /accountVerification/placeholder（主体认证公共页）
            ├─ 个人认证卡片 → individualEntityVerification（3 步向导）
            └─ 企业认证卡片 → enterpriseEntityVerification（3 步向导）
                 └─ 提交成功 → approvalStatus（审批状态页）

认证向导内点「取消」→ placeholder
路由守卫拦截非认证页 → 按 enrollType 跳转 placeholder / approvalStatus
```

**说明：**

- 不再使用登录弹窗选类型；`placeholder` 为未认证（enrollType=2）入口。
- enrollType=1/3 进入 `approvalStatus`；enrollType=0 进业务系统。
- `/accountVerification`（`index.vue`）为遗留中转页，正常流程不经过。
- 认证相关页面隐藏侧栏，内容区居中展示。

---

## 二、路由与页面

| 路由                                                | 页面文件                                 | 作用                                        |
| --------------------------------------------------- | ---------------------------------------- | ------------------------------------------- |
| `/accountVerification`                              | `index.vue`                              | 遗留中转页，按 `authType` 跳转个人/企业认证 |
| `/accountVerification/individualEntityVerification` | `individualEntityVerification/index.vue` | 个人认证（3 步）                            |
| `/accountVerification/enterpriseEntityVerification` | `EnterpriseEntityVerification/index.vue` | 企业认证（3 步）                            |
| `/accountVerification/placeholder`                  | `placeholder/index.vue`                  | 公共页：认证入口选择                        |
| `/accountVerification/approvalStatus`               | `approvalStatus/index.vue`               | 提交后的审批进度                            |

---

## 三、目录结构

### 1. 页面 `src/views/accountVerification/`

```
accountVerification/
├── index.vue                          # 遗留中转页
├── README.md
│
├── approvalStatus/index.vue           # 审批状态页
├── placeholder/index.vue              # 主体认证公共页
│
├── individualEntityVerification/
│   ├── index.vue                      # 主页面：步骤调度、提交
│   └── components/                    # 模块私有组件（小驼峰）
│       ├── basicInfoStep.vue
│       ├── foundationInfoStep.vue
│       └── userVerificationStep.vue
│
├── EnterpriseEntityVerification/
│   ├── index.vue
│   └── components/
│       ├── basicInfoStep.vue
│       ├── foundationInfoStep.vue
│       ├── identityVerificationStep.vue
│       └── serviceProviderVerificationStep.vue
│
├── shared/components/
│   ├── basicInfoStep.vue
│   └── commitmentVerificationStep.vue
│
├── components/
│   ├── verificationWizardBase.vue
│   ├── verificationSteps.vue
│   ├── imageUploadField.vue
│   └── commitmentFileUpload.vue
│
└── composables/
    ├── useFormLabelFull.ts
    └── useStepFormValidation.ts
```

### 2. 接口与类型 `src/api/accountVerification/`

```
accountVerification/
├── index.ts                 # 接口封装（status / 上传 / 提交 / 撤回等）
├── types.ts                 # 接口 VO、入参、enrollType 等
├── sharedFormTypes.ts       # 步骤条、上传字段、承诺函等共用表单类型
├── individualFormTypes.ts   # 个人认证表单类型与步骤配置
└── enterpriseFormTypes.ts   # 企业认证表单类型与步骤配置
```

### 3. 工具 `src/utils/accountVerification/`

```
fileUpload.ts / formRules.ts / verificationSubmit.ts
verificationDraftStorage.ts / reAuthVerification.ts
personAuthApproval.ts / templateDownload.ts
businessLicenseVerify.ts / identityVerificationCheck.ts
```

### 4. 样式 `src/assets/styles/accountVerification/`

```
layout.scss      # 页面壳 / 内容区 / 面板 mixin（placeholder、向导等）
step-form.scss   # 步骤表单 label / 三列布局 / 证件照等 mixin
```

页面内按需引入示例：

```scss
@use '@/assets/styles/accountVerification/layout.scss' as verificationLayout;
@use '@/assets/styles/accountVerification/step-form.scss' as stepForm;
```

**注意：** 不要把上述 scss 挂到 `assets/styles/index.scss` 全局入口。

---

## 四、页面详解

### 1. 主体认证公共页 `placeholder/index.vue`

- 顶部实名认证须知横幅
- 个人 / 企业认证入口卡片

### 2. 审批状态页 `approvalStatus/index.vue`

- 展示审批进度；支持撤回、驳回后重新认证
- 撤回后保留草稿，再次进入向导可回填文件（ossId）

### 3. 个人认证 / 企业认证

- 个人/企业均为 3 步；企业第 3 步「身份认证」勾选使用方/提供方/服务商并上传对应材料
- 文件上传走 `POST /resource/oss/upload`，表单保存 **ossId**
- 提交组装见 `utils/accountVerification/verificationSubmit.ts`

### 4. 向导布局 `verificationWizardBase.vue`

- 步骤条 + 表单区 + 底栏；表单区撑满视口剩余高度

---

## 五、类型约定

| 文件 / 符号              | 说明                                              |
| ------------------------ | ------------------------------------------------- |
| `sharedFormTypes.ts`     | `VerificationStepExpose`、`UploadedDocFile` 等    |
| `individualFormTypes.ts` | 个人完整表单与 `createIndividualVerificationForm` |
| `enterpriseFormTypes.ts` | 企业完整表单与 `createEnterpriseVerificationForm` |
| `types.ts`               | 后端接口 VO / Payload / `ENROLL_TYPE`             |

---

## 六、接口对接要点

| 能力            | 入口                                                            |
| --------------- | --------------------------------------------------------------- |
| 用户认证状态    | `getUserVerificationStatus`（`/user/status`）                   |
| 图片 / 文档上传 | `uploadVerificationImage` / `Document` → OSS                    |
| 个人 / 企业提交 | `submitIndividualVerification` / `submitEnterpriseVerification` |
| 审批进度 / 撤回 | `getMyPersonAuthApply` / `withdrawPersonAuthApply`              |

---

## 七、相关外部文件

| 文件                                     | 关系                           |
| ---------------------------------------- | ------------------------------ |
| `src/api/accountVerification/`           | 接口与全部类型                 |
| `src/utils/accountVerification/`         | 提交组装、草稿、回显、上传校验 |
| `src/assets/styles/accountVerification/` | 模块样式 mixin                 |
| `src/store/modules/subjectIdentity.ts`   | 认证类型选择、路由常量         |
| `src/utils/subjectIdentity.ts`           | 是否需认证、路由分流           |
| `src/permission.ts`                      | 路由守卫                       |
| `src/views/login.vue`                    | 登录后同步认证状态并跳转       |

---

## 八、开发备注

- 布局样式仅通过页面 `@use` 引入，勿改全局 `assets/styles/index.scss`。
- 步骤组件通过 `defineExpose({ validate })` 供父页面校验。
- 企业目录名 `EnterpriseEntityVerification` 与路由 `enterpriseEntityVerification` 大小写不一致，引用路径时注意。
