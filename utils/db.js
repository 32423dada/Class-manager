// utils/db.js 数据访问统一入口（本地存储版）
// 页面只依赖这一个模块；以后要接后端，替换本文件即可，页面不用动。
const local = require('./localdb')

const C = local.C
const cmd = local.cmd
const list = local.list
const get = local.get
const add = local.add
const update = local.update
const remove = local.remove
const count = local.count
const getByIds = local.getByIds

// 本地版"云函数"：login / joinClass / taskStats
function call(name, data = {}) {
  return local.call(name, data)
}

module.exports = { C, cmd, list, get, add, update, remove, count, getByIds, call }
