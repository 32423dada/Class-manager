const readingService = require('../../utils/services/reading');

Page({
  data: {
    mode: 'read',
    modes: [
      { key: 'read', text: '跟读' },
      { key: 'dictation', text: '听写' },
      { key: 'listening', text: '课前听' },
      { key: 'speak', text: '听口练习' },
      { key: 'unit', text: '单元卷' }
    ],
    units: [],
    unitIndex: 0,
    unitName: '',
    sourceText: '',
    sentences: [],
    recordings: [],
    recordingIndex: -1,
    submitted: null,
    customWords: '',
    wordCount: 8,
    words: [],
    answers: {},
    result: null,
    audioPath: '',
    audioPlaying: false,
    prompts: [],
    promptRecordings: []
  },

  onLoad() {
    Promise.all([readingService.getUnits(), readingService.getPrompts()]).then(res => {
      const units = res[0] || [];
      this.setData({
        units,
        prompts: res[1] || [],
        unitName: units[0] ? units[0].name : ''
      }, () => this.resetMode());
    });
    this.initRecorder();
  },

  onUnload() {
    if (this.audio) this.audio.destroy();
  },

  initRecorder() {
    if (!wx.getRecorderManager) return;
    const rec = wx.getRecorderManager();
    this.recorder = rec;
    rec.onStop(res => {
      const target = this.recordTarget;
      this.recordTarget = null;
      this.setData({ recordingIndex: -1 });
      if (!target || !res || !res.tempFilePath) return;
      const item = { path: res.tempFilePath, duration: Math.round((res.duration || 0) / 1000) };
      if (target.type === 'sentence') {
        const list = this.data.recordings.slice();
        list[target.index] = item;
        this.setData({ recordings: list });
      } else if (target.type === 'prompt') {
        const list = this.data.promptRecordings.slice();
        list[target.index] = item;
        this.setData({ promptRecordings: list });
      }
    });
    if (rec.onError) {
      rec.onError(() => {
        this.recordTarget = null;
        this.setData({ recordingIndex: -1 });
        wx.showToast({ title: '录音失败，请检查权限', icon: 'none' });
      });
    }
  },

  switchMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode, submitted: null, result: null }, () => this.resetMode());
  },

  resetMode() {
    const mode = this.data.mode;
    const unit = this.data.units[this.data.unitIndex] || {};
    if (mode === 'read') {
      const text = this.data.sourceText || (unit.sentences || []).join('\n');
      this.setData({
        sourceText: text,
        sentences: readingService.splitSentences(text),
        recordings: []
      });
    } else if (mode === 'dictation' || mode === 'unit') {
      this.generateWords();
    } else if (mode === 'listening') {
      this.setData({
        sentences: readingService.splitSentences((unit.sentences || []).join('\n')),
        recordings: []
      });
    }
  },

  unitChange(e) {
    const index = Number(e.detail.value);
    const unit = this.data.units[index] || {};
    this.setData({ unitIndex: index, unitName: unit.name }, () => this.resetMode());
  },

  inputSource(e) {
    this.setData({ sourceText: e.detail.value });
  },

  generateSentences() {
    const list = readingService.splitSentences(this.data.sourceText);
    if (!list.length) return wx.showToast({ title: '请先输入跟读内容', icon: 'none' });
    this.setData({ sentences: list, recordings: [], submitted: null, result: null });
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      success: res => {
        const path = (res.tempFilePaths || [])[0];
        if (!path) return;
        wx.showLoading({ title: '识别中', mask: true });
        readingService.ocrText(path).then(text => {
          wx.hideLoading();
          this.setData({ sourceText: text }, () => this.generateSentences());
        }).catch(() => {
          wx.hideLoading();
          wx.showModal({
            title: '暂时无法识别',
            content: 'OCR 服务未配置或识别失败，可以直接粘贴课文内容后再生成。',
            showCancel: false
          });
        });
      }
    });
  },

  toggleRecord(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (!this.recorder) {
      return wx.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['mp3', 'm4a', 'wav'],
        success: r => {
          const file = (r.tempFiles || [])[0];
          if (!file) return;
          const list = this.data.recordings.slice();
          list[index] = { path: file.path, duration: 0 };
          this.setData({ recordings: list });
        }
      });
    }
    if (this.data.recordingIndex === index) {
      this.recorder.stop();
      return;
    }
    this.recordTarget = { type: 'sentence', index };
    this.setData({ recordingIndex: index });
    this.recorder.start({ duration: 60000, format: 'mp3' });
  },

  togglePromptRecord(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (!this.recorder) return wx.showToast({ title: '当前环境不支持录音', icon: 'none' });
    if (this.data.recordingIndex === 1000 + index) {
      this.recorder.stop();
      return;
    }
    this.recordTarget = { type: 'prompt', index };
    this.setData({ recordingIndex: 1000 + index });
    this.recorder.start({ duration: 60000, format: 'mp3' });
  },

  playPath(path) {
    if (!path || !wx.createInnerAudioContext) return;
    if (!this.audio) this.audio = wx.createInnerAudioContext();
    this.audio.src = path;
    this.audio.play();
  },

  playRecording(e) {
    const item = this.data.recordings[Number(e.currentTarget.dataset.index)];
    if (item) this.playPath(item.path);
  },

  playPrompt(e) {
    const item = this.data.promptRecordings[Number(e.currentTarget.dataset.index)];
    if (item) this.playPath(item.path);
  },

  submitReading() {
    const total = this.data.sentences.length;
    const done = this.data.recordings.filter(Boolean).length;
    if (!total) return wx.showToast({ title: '请先生成跟读内容', icon: 'none' });
    if (!done) return wx.showToast({ title: '请至少录制一句', icon: 'none' });
    const score = Math.round(done / total * 100);
    readingService.saveRecord({
      mode: 'read',
      content: this.data.sourceText,
      sentences: this.data.sentences,
      recordings: this.data.recordings,
      score,
      correct: done,
      total
    }).then(record => {
      this.setData({ submitted: record });
      wx.showToast({ title: '跟读已提交', icon: 'success' });
    });
  },

  inputCustomWords(e) {
    this.setData({ customWords: e.detail.value });
  },

  inputWordCount(e) {
    this.setData({ wordCount: Number(e.detail.value) || 8 });
  },

  generateWords() {
    readingService.generateWords(
      (this.data.units[this.data.unitIndex] || {}).id,
      this.data.wordCount,
      this.data.mode === 'dictation' ? this.data.customWords : ''
    ).then(words => {
      this.setData({ words, answers: {}, result: null, submitted: null, sentences: [], recordings: [] });
    });
  },

  inputWord(e) {
    this.setData({ ['answers.' + e.currentTarget.dataset.index]: e.detail.value });
  },

  checkWords() {
    const result = readingService.checkDictation(this.data.words, this.data.answers);
    this.setData({ result });
    readingService.saveRecord({
      mode: this.data.mode,
      words: this.data.words,
      answers: this.data.answers,
      score: result.score,
      correct: result.correct,
      total: result.total
    }).then(record => this.setData({ submitted: record }));
  },

  chooseAudio() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['mp3', 'm4a', 'wav'],
      success: r => {
        const file = (r.tempFiles || [])[0];
        if (file) this.setData({ audioPath: file.path });
      }
    });
  },

  toggleAudio() {
    if (!this.data.audioPath) return wx.showToast({ title: '请先选择课文音频', icon: 'none' });
    if (!wx.createInnerAudioContext) return;
    if (!this.audio) {
      this.audio = wx.createInnerAudioContext();
      this.audio.onEnded(() => this.setData({ audioPlaying: false }));
    }
    if (this.data.audioPlaying) {
      this.audio.pause();
      this.setData({ audioPlaying: false });
    } else {
      this.audio.src = this.data.audioPath;
      this.audio.play();
      this.setData({ audioPlaying: true });
    }
  },

  submitSpeak() {
    const done = this.data.promptRecordings.filter(Boolean).length;
    if (!done) return wx.showToast({ title: '请至少录制一题', icon: 'none' });
    readingService.saveRecord({
      mode: 'speak',
      content: this.data.prompts.map(p => p.text).join('\n'),
      recordings: this.data.promptRecordings,
      score: Math.round(done / this.data.prompts.length * 100),
      correct: done,
      total: this.data.prompts.length
    }).then(record => {
      this.setData({ submitted: record });
      wx.showToast({ title: '练习已提交', icon: 'success' });
    });
  },

  clearResult() {
    this.setData({ submitted: null, result: null });
  }
});
