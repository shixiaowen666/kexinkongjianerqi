import FileSaver from 'file-saver';
import request from '@sx2a/utils/request';
import { tansParams, blobValidate } from '@sx2a/utils/ruoyi';
import { errorCode } from '@sx2a/utils/errorCode';

/** A 类专用导出下载：走 A 类 request（二期后端），不使用一期 proxy.download。 */
export const download = async (url: string, params: any, fileName: string) => {
  const loading = ElLoading.service({ text: '正在下载数据，请稍候', background: 'rgba(0, 0, 0, 0.7)' });
  try {
    const resp: any = await request({
      url,
      method: 'post',
      data: params,
      transformRequest: [(p: any) => tansParams(p)],
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      responseType: 'blob'
    });
    if (blobValidate(resp)) {
      FileSaver.saveAs(new Blob([resp]), fileName);
    } else {
      const resText = await new Blob([resp]).text();
      const rspObj = JSON.parse(resText);
      ElMessage.error(errorCode[rspObj.code] || rspObj.msg || errorCode['default']);
    }
  } catch (r) {
    console.error(r);
    ElMessage.error('下载文件出现错误，请联系管理员！');
  } finally {
    loading.close();
  }
};
