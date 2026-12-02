// utils/request.js —— 统一请求层：token、错误码、401 重登、上传
const cfg = require('../config/index');
const storage = require('./services/storage');

const KEY_TOKEN = 'token';

function token() {
  return storage.read(KEY_TOKEN, '');
}

function setToken(value) {
  if (value) storage.write(KEY_TOKEN, value);
  else storage.remove(KEY_TOKEN);
}

function networkError(message) {
  const err = new Error(message || '网络异常，请检查后端服务');
  err.network = true;
  return err;
}

function request(method, path, data, options) {
  const opts = options || {};
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' };
    const t = token();
    if (t && !opts.noAuth) header.Authorization = 'Bearer ' + t;

    wx.request({
      url: cfg.baseUrl + '?r=' + path,
      method: method,
      data: data || {},
      header: header,
      timeout: cfg.timeout,
      success(res) {
        const body = res.data || {};
        if (res.statusCode === 401 || body.code === 401) {
          setToken('');
          if (opts.retried) {
            return reject(new Error('登录已失效，请重新进入小程序'));
          }
          // 交给 auth 重新登录后重试一次
          const auth = require('./services/auth');
          return auth.ensureLogin(true)
            .then(() => {
              const fresh = token();
              // 没换到真 token 就别再重试，否则会 401 死循环
              if (!fresh || fresh.indexOf('local-') === 0) {
                throw new Error(body.msg || '登录失败，请确认后端服务已启动');
              }
              return request(method, path, data, Object.assign({}, opts, { retried: true }));
            })
            .then(resolve)
            .catch(reject);
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          return resolve(body.data);
        }
        const err = new Error(body.msg || ('请求失败(' + res.statusCode + ')'));
        err.code = body.code;
        reject(err);
      },
      fail(err) {
        reject(networkError(err && err.errMsg));
      }
    });
  });
}

function upload(path, filePath, formData) {
  return new Promise((resolve, reject) => {
    const t = token();
    wx.uploadFile({
      url: cfg.baseUrl + '?r=' + path,
      filePath: filePath,
      name: 'file',
      formData: formData || {},
      header: t ? { Authorization: 'Bearer ' + t } : {},
      timeout: cfg.timeout * 2,
      success(res) {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (e) {
          body = {};
        }
        if (body.code === 0) return resolve(body.data);
        reject(new Error(body.msg || '上传失败'));
      },
      fail(err) {
        reject(networkError(err && err.errMsg));
      }
    });
  });
}

module.exports = {
  token,
  setToken,
  get: (path, data) => request('GET', path, data),
  post: (path, data, options) => request('POST', path, data, options),
  upload
};
