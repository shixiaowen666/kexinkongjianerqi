import modal from './modal';
import tab from './tab';
import download from './download';

import { download as dl } from '@/utils/request';
import { useDict } from '@/utils/dict';
import { getConfigKey, updateConfigByKey } from '@/api/system/config';
import { parseTime, addDateRange, handleTree } from '@/utils/ruoyi';

import { App } from 'vue';

export default function installPlugin(app: App) {
  app.config.globalProperties.$tab = tab;
  app.config.globalProperties.$modal = modal;
  app.config.globalProperties.$download = download;

  app.config.globalProperties.useDict = useDict;
  app.config.globalProperties.getConfigKey = getConfigKey;
  app.config.globalProperties.updateConfigByKey = updateConfigByKey;
  app.config.globalProperties.download = dl;
  app.config.globalProperties.parseTime = parseTime;
  app.config.globalProperties.handleTree = handleTree;
  app.config.globalProperties.addDateRange = addDateRange;
}
