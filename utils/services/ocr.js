// utils/services/ocr.js
// 文字识别门面：优先百度通用文字识别，其次微信服务市场 OCR
const baidu = require('./ocr-baidu');

const SERVICE_ID = 'wx79ac3de8be320b71'; // 微信 OCR（腾讯云）
const API = 'OcrAllInOne';
const OCR_TYPE_COMMON = 8;               // 通用印刷体

/* ============ 微信服务市场 ============ */

function smsSupported() {
  return !!(wx.serviceMarket && wx.serviceMarket.invokeService && wx.serviceMarket.CDN);
}

function collectText(node, out) {
  if (!node) return out;
  if (Array.isArray(node)) {
    node.forEach(n => collectText(n, out));
    return out;
  }
  if (typeof node === 'object') {
    ['text', 'words', 'content', 'value'].forEach(k => {
      if (typeof node[k] === 'string' && node[k].trim()) out.push(node[k].trim());
    });
    Object.keys(node).forEach(k => {
      if (['text', 'words', 'content', 'value'].indexOf(k) < 0) collectText(node[k], out);
    });
  }
  return out;
}

function normalizeLines(arr) {
  const out = [];
  (arr || []).forEach(s => {
    const t = String(s).trim();
    if (!t) return;
    if (out.length && out[out.length - 1] === t) return;
    out.push(t);
  });
  return out;
}

function smsRecognize(filePath) {
  return new Promise((resolve, reject) => {
    wx.serviceMarket.invokeService({
      service: SERVICE_ID,
      api: API,
      data: {
        img_url: new wx.serviceMarket.CDN({ type: 'filePath', filePath }),
        data_type: 3,
        ocr_type: OCR_TYPE_COMMON
      },
      success: res => {
        const lines = normalizeLines(collectText(res, []));
        if (!lines.length) return reject(new Error('没有识别到文字'));
        resolve({ lines, source: 'serviceMarket' });
      },
      fail: err => {
        let msg = '识别失败';
        try {
          if (err && err.errMsg) msg = err.errMsg;
          else if (typeof err === 'string') msg = err;
          else msg = JSON.stringify(err);
        } catch (e) { /* ignore */ }
        reject(new Error('服务市场：' + msg));
      }
    });
  });
}

/* ============ 对外接口 ============ */

// 有哪些可用的识别通道
function available() {
  return {
    baidu: baidu.configured(),
    serviceMarket: smsSupported()
  };
}

function supported() {
  const a = available();
  return a.baidu || a.serviceMarket;
}

const GUIDE = '请在 utils/config/ocr-config.js 里填入百度 OCR 的 API Key / Secret Key（免费申请），或在微信服务市场开通 OCR。';

/**
 * 识别图片文字
 * @returns {Promise<{lines: string[], source: string}>}
 */
function recognize(filePath) {
  if (!filePath) return Promise.reject(new Error('没有图片'));

  const a = available();

  if (a.baidu) {
    return baidu.recognize(filePath).then(r => ({
      lines: normalizeLines(r.lines),
      source: 'baidu'
    }));
  }

  if (a.serviceMarket) {
    return smsRecognize(filePath);
  }

  return Promise.reject(new Error('未配置 OCR 服务。' + GUIDE));
}

module.exports = { supported, available, recognize, normalizeLines, GUIDE };
