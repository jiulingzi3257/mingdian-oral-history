'use strict';
require('./config/env');
const express = require('express');
const path = require('path');
const fs = require('fs');

const interviewRouter = require('./routes/interview');
const archiveRouter = require('./routes/archive');
const exportRouter = require('./routes/export');

const app = express();
const PORT = Number(process.env.PORT) || 9000;
const HOST = process.env.HOST || process.env.HOSTNAME || '0.0.0.0';

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  const model = process.env.MODEL_PROVIDER || 'mock';
  let modelDetail = null;
  try {
    const { getModelProvider } = require('./providers/model');
    const provider = getModelProvider();
    modelDetail = typeof provider.describe === 'function' ? provider.describe() : { provider: provider.name };
  } catch (err) {
    modelDetail = { error: err.message };
  }
  res.json({
    status: 'ok',
    providers: {
      model,
      modelDetail,
      asr: process.env.ASR_PROVIDER || 'mock',
      tts: process.env.TTS_PROVIDER || 'mock'
    },
    guard: 'reply-guard: 规则层动作与话术可覆盖模型输出，hold 动作不调用模型',
    note: model === 'mock'
      ? '模型为 mock 占位；ASR/TTS 为占位实现，真实服务经环境变量切换。'
      : '模型已接入真实服务；ASR/TTS 仍为占位实现。'
  });
});

app.use('/api', interviewRouter);
app.use('/api', archiveRouter);
app.use('/api/export', exportRouter);

// 前端构建产物托管（web/dist 存在时启用）
const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

// 统一错误处理
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: '服务器内部错误', detail: err.message });
});

app.listen(PORT, HOST, () => {
  console.log(`明典人生后端已启动：http://${HOST}:${PORT}`);
});

module.exports = app;
