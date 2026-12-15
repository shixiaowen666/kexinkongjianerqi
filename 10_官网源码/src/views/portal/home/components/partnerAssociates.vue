<!--
  标题：         partnerAssociates.vue
  功能：         首页合作伙伴
  说明：         标题样式对齐核心优势，下方为紫框 Logo 墙
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-10-29
  修改记录：
  - 2026-10-29：按设计稿新增合作伙伴，标题对齐核心优势，Logo 墙 1235×313
 -->
<template>
  <section class="partner-associates">
    <header class="partner-associates__head">
      <div class="partner-associates__titles">
        <span class="partner-associates__en">ASSOCIATE</span>
        <span class="partner-associates__zh">合作伙伴</span>
      </div>
      <i class="partner-associates__bar"></i>
      <p class="partner-associates__slogan">勇做先锋，开拓创新，深耕数字资产，共铸数据价值新篇章</p>
    </header>

    <div class="partner-associates__board">
      <div v-for="(row, rowIndex) in logoRows" :key="`row-${rowIndex}`" class="partner-associates__row">
        <img v-for="item in row" :key="item.name" class="partner-associates__logo" :src="item.src" :alt="item.name" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts" name="PartnerAssociates">
import partnerUnigroup from '@/assets/images/partners/partner-unigroup.png';
import partnerHuaXinGas from '@/assets/images/partners/partner-hua-xin-gas.png';
import partnerTzc from '@/assets/images/partners/partner-tzc.png';
import partnerChinaTelecom from '@/assets/images/partners/partner-china-telecom.png';
import partnerChinaUnicom from '@/assets/images/partners/partner-china-unicom.png';
import partnerChinaMobile from '@/assets/images/partners/partner-china-mobile.png';
import partnerStateGrid from '@/assets/images/partners/partner-state-grid.png';
import partnerInspur from '@/assets/images/partners/partner-inspur.png';
import partnerDentons from '@/assets/images/partners/partner-dentons.png';
import partnerEverbrightBank from '@/assets/images/partners/partner-everbright-bank.png';
import partnerCqc from '@/assets/images/partners/partner-cqc.png';
import partnerCtctc from '@/assets/images/partners/partner-ctctc.png';
import partnerTopnewInfo from '@/assets/images/partners/partner-topnew-info.png';
import partnerKpmg from '@/assets/images/partners/partner-kpmg.png';
import partnerShanxiHuaju from '@/assets/images/partners/partner-shanxi-huaju-law-firm.png';
import partnerBtxa from '@/assets/images/partners/partner-btxa.png';

interface PartnerLogo {
  name: string;
  src: string;
}

const logoRows: PartnerLogo[][] = [
  [
    { name: '紫光', src: partnerUnigroup },
    { name: '华新燃气', src: partnerHuaXinGas },
    { name: '太重集团', src: partnerTzc },
    { name: '中国电信', src: partnerChinaTelecom },
    { name: '中国联通', src: partnerChinaUnicom },
    { name: '中国移动', src: partnerChinaMobile },
    { name: '国家电网', src: partnerStateGrid }
  ],
  [
    { name: '浪潮', src: partnerInspur },
    { name: '大成', src: partnerDentons },
    { name: '中国光大银行', src: partnerEverbrightBank },
    { name: '中国质量认证中心', src: partnerCqc },
    { name: '中国太原煤炭交易中心', src: partnerCtctc },
    { name: '铜牛信息', src: partnerTopnewInfo }
  ],
  [
    { name: 'KPMG', src: partnerKpmg },
    { name: '山西华炬律师事务所', src: partnerShanxiHuaju },
    { name: '比特信安', src: partnerBtxa }
  ]
];
</script>

<style lang="scss" scoped>
.partner-associates {
  width: 100%;
  margin-top: 54px;
  padding-bottom: 150px;
}

.partner-associates__head {
  display: flex;
  align-items: center;
  width: 1240px;
  margin: 0 auto 36px;
}

.partner-associates__titles {
  display: flex;
  flex-direction: column;
}

.partner-associates__en {
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
}

.partner-associates__zh {
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 28px;
}

.partner-associates__bar {
  width: 2px;
  height: 44px;
  margin: 0 16px 0 18px;
  background: #7466a3;
}

.partner-associates__slogan {
  margin: 0;
  color: #999999;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 28px;
}

.partner-associates__board {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  width: 1235px;
  height: 313px;
  margin-left: 368px;
  padding: 24px 28px;
}

.partner-associates__row {
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  width: 100%;
  min-height: 0;
}

.partner-associates__logo {
  display: block;
  width: auto;
  max-width: 148px;
  height: 56px;
  object-fit: contain;
}
</style>
