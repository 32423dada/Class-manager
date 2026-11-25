// utils/upload.js 图片存取（本地版：拷贝到小程序沙箱目录）
function extOf(filePath) {
  const m = filePath.match(/\.(\w+)$/)
  return m ? m[1] : 'jpg'
}

function saveLocal(filePath, dir) {
  try {
    const fs = wx.getFileSystemManager()
    const dest = wx.env.USER_DATA_PATH + '/' + dir + '_' +
      Date.now() + '_' + Math.floor(Math.random() * 1e6) + '.' + extOf(filePath)
    fs.copyFileSync(filePath, dest)
    return dest
  } catch (e) {
    console.warn('本地保存图片失败，使用临时路径', e)
    return filePath
  }
}

async function uploadImage(filePath, dir = 'task') {
  return saveLocal(filePath, dir)
}

async function uploadImages(paths = [], dir = 'task') {
  const out = []
  for (let i = 0; i < paths.length; i++) out.push(saveLocal(paths[i], dir))
  return out
}

// 本地路径可直接给 <image> 用
async function tempUrls(fileIDs = []) {
  return fileIDs.slice()
}

module.exports = { uploadImage, uploadImages, tempUrls }
