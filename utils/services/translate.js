// utils/services/translate.js
// 图片翻译：百度图片翻译接口（和 OCR 共用同一套 Key）
//   POST https://aip.baidubce.com/file/2.0/mt/pictrans/v1?access_token=xxx
//   参数：image(文件), from, to
//   返回：data.content[{ src, dst }]

const ocrBaidu = require('./ocr-baidu');

const PIC_TRANS_URL = 'https://aip.baidubce.com/file/2.0/mt/pictrans/v1';

function configured() {
  return ocrBaidu.configured();
}

/**
 * 翻译图片中的文字
 * @param {string} filePath 本地图片路径
 * @param {string} from 'en' | 'zh' | 'auto'
 * @param {string} to   'zh' | 'en'
 * @returns {Promise<{pairs: Array<{src:string,dst:string}>, from:string, to:string}>}
 */
function translateImage(filePath, from, to) {
  if (!filePath) return Promise.reject(new Error('没有图片'));
  if (!configured()) return Promise.reject(new Error('未配置翻译服务密钥'));

  return ocrBaidu.getToken().then(token => new Promise((resolve, reject) => {
    wx.uploadFile({
      url: PIC_TRANS_URL + '?access_token=' + token,
      filePath,
      name: 'image',
      formData: { from, to },
      success: res => {
        let data;
        try {
          data = JSON.parse(res.data);
        } catch (e) {
          return reject(new Error('返回内容解析失败'));
        }

        const code = String(data.error_code);
        if (code !== '0') {
          return reject(new Error('翻译失败：' + (data.error_msg || code)));
        }

        const content = (data.data && data.data.content) || [];
        if (!content.length) return reject(new Error('没有识别到可翻译的文字'));

        resolve({
          pairs: content.map(it => ({
            src: String(it.src || '').trim(),
            dst: String(it.dst || '').trim()
          })),
          from: data.data.from,
          to: data.data.to
        });
      },
      fail: err => {
        const msg = (err && err.errMsg) || '上传失败';
        reject(new Error('网络请求失败：' + msg));
      }
    });
  }));
}

module.exports = { configured, translateImage };
