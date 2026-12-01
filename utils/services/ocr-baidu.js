// utils/services/ocr-baidu.js
// 百度通用文字识别（前端直连）
//
// 接口：
//   1) 换取 access_token: POST https://aip.baidubce.com/oauth/2.0/token
//   2) 通用识别:          POST https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic
//
// 需要在「小程序后台 → 开发管理 → 服务器域名 → request 合法域名」
// 里加上 https://aip.baidubce.com

const cfg = require('../config/ocr-config');

const TOKEN_URL = 'https://aip.baidubce.com/oauth/2.0/token';
const OCR_URL = 'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic';

let cache = { token: '', expireAt: 0 };

function configured() {
  const b = cfg.baidu || {};
  return !!(b.apiKey && b.secretKey);
}

function getToken() {
  return new Promise((resolve, reject) => {
    if (cache.token && Date.now() < cache.expireAt) return resolve(cache.token);

    const b = cfg.baidu || {};
    wx.request({
      url: TOKEN_URL,
      method: 'POST',
      header: { 'content-type': 'application/x-www-form-urlencoded' },
      data: {
        grant_type: 'client_credentials',
        client_id: b.apiKey,
        client_secret: b.secretKey
      },
      success: res => {
        const data = res.data || {};
        if (!data.access_token) {
          return reject(new Error('百度 token 获取失败：' + (data.error_description || data.error || '未知原因')));
        }
        cache.token = data.access_token;
        cache.expireAt = Date.now() + ((data.expires_in || 2592000) - 120) * 1000;
        resolve(cache.token);
      },
      fail: err => reject(new Error('网络请求失败：' + (err.errMsg || '请检查域名白名单')))
    });
  });
}

function readBase64(filePath) {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: res => resolve(res.data),
      fail: () => reject(new Error('读取图片失败'))
    });
  });
}

// 百度要求 base64 后不超过 4MB，先压缩
const MAX_BASE64 = 4 * 1024 * 1024;

function compress(filePath) {
  return new Promise(resolve => {
    if (!wx.compressImage) return resolve(filePath);
    wx.compressImage({
      src: filePath,
      quality: 70,
      success: r => resolve(r.tempFilePath || filePath),
      fail: () => resolve(filePath)
    });
  });
}

/**
 * 识别图片文字
 * @returns {Promise<{lines: string[]}>}
 */
function recognize(filePath) {
  if (!configured()) return Promise.reject(new Error('未配置百度 OCR 密钥'));

  return compress(filePath)
    .then(p => readBase64(p))
    .then(base64 => {
      if (base64.length > MAX_BASE64) {
        throw new Error('图片太大，请换一张或裁剪后再试');
      }
      return getToken().then(token => ({ base64, token }));
    })
    .then(({ base64, token }) => new Promise((resolve, reject) => {
      wx.request({
        url: OCR_URL + '?access_token=' + token,
        method: 'POST',
        header: { 'content-type': 'application/x-www-form-urlencoded' },
        data: { image: base64 },
        timeout: 30000,
        success: res => {
          const data = res.data || {};
          if (data.error_code) {
            return reject(new Error('百度识别失败：' + (data.error_msg || data.error_code)));
          }
          const list = (data.words_result || []).map(it => it.words).filter(Boolean);
          if (!list.length) return reject(new Error('没有识别到文字'));
          resolve({ lines: list });
        },
        fail: err => reject(new Error('网络请求失败：' + (err.errMsg || '请检查域名白名单')))
      });
    }));
}

module.exports = { configured, recognize, getToken, compress };
