/**
 * 微信健康提醒服务端主程序
 */
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const database = require('./database');
const wechat = require('./wechat');
const scheduler = require('./scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// 请求日志
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleString()}] ${req.method} ${req.path}`);
  next();
});

// ==================== 微信服务器验证 ====================

// Token，与微信后台配置一致
const WECHAT_TOKEN = 'wechat_remind';

/**
 * 验证微信服务器签名
 */
function verifyWechatSignature(token, signature, timestamp, nonce) {
  const crypto = require('crypto');
  // 1. 将 token、timestamp、nonce 按字典序排序
  const arr = [token, timestamp, nonce].sort();
  // 2. 拼接成字符串
  const str = arr.join('');
  // 3. SHA1 加密
  const sha1 = crypto.createHash('sha1');
  sha1.update(str);
  const hash = sha1.digest('hex');
  // 4. 比对 signature
  return hash === signature;
}

/**
 * 微信服务器验证接口
 * GET: 用于配置时验证
 * POST: 接收微信消息推送
 */
app.all('/api/wechat', async (req, res) => {
  const { signature, timestamp, nonce, echostr } = req.query;
  
  // GET 请求：微信服务器验证
  if (req.method === 'GET') {
    console.log('收到微信服务器验证请求:', { signature, timestamp, nonce, echostr });
    
    if (!signature || !timestamp || !nonce || !echostr) {
      return res.status(400).send('缺少必要参数');
    }
    
    const isValid = verifyWechatSignature(WECHAT_TOKEN, signature, timestamp, nonce);
    
    if (isValid) {
      console.log('✅ 微信服务器验证成功');
      // 必须原样返回 echostr
      return res.send(echostr);
    } else {
      console.log('❌ 微信服务器验证失败');
      return res.status(403).send('验证失败');
    }
  }
  
  // POST 请求：接收微信消息
  if (req.method === 'POST') {
    console.log('收到微信消息:', req.body);
    // 这里可以处理用户发送的消息，返回自动回复
    res.send('success');
  }
});

// ==================== API 路由 ====================

// 健康检查
app.get('/api/health', async (req, res) => {
  const config = await wechat.testConfig();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    wechat: config,
    scheduler: scheduler.getStatus()
  });
});

// 获取所有提醒
app.get('/api/reminders', async (req, res) => {
  try {
    const reminders = await database.getAllReminders();
    res.json({ success: true, data: reminders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取单个提醒
app.get('/api/reminders/:id', async (req, res) => {
  try {
    const reminder = await database.getReminderById(req.params.id);
    if (!reminder) {
      return res.status(404).json({ success: false, message: '提醒不存在' });
    }
    res.json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 添加提醒
app.post('/api/reminders', async (req, res) => {
  try {
    const { name, type, time, content } = req.body;
    
    // 验证必填字段
    if (!name || !time || !content) {
      return res.status(400).json({ 
        success: false, 
        message: 'name, time, content 为必填项' 
      });
    }
    
    // 验证时间格式
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      return res.status(400).json({ 
        success: false, 
        message: '时间格式错误，请使用 HH:MM' 
      });
    }
    
    const reminder = await database.addReminder({ name, type, content, time });
    
    // 添加到定时任务
    await scheduler.addReminder({ ...reminder, enabled: 1 });
    
    res.json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新提醒
app.put('/api/reminders/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const updates = req.body;
    
    // 验证时间格式
    if (updates.time) {
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(updates.time)) {
        return res.status(400).json({ 
          success: false, 
          message: '时间格式错误，请使用 HH:MM' 
        });
      }
    }
    
    const result = await database.updateReminder(id, updates);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: '提醒不存在' });
    }
    
    // 更新定时任务
    const updated = await database.getReminderById(id);
    await scheduler.updateReminder(updated);
    
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 删除提醒
app.delete('/api/reminders/:id', async (req, res) => {
  try {
    const id = req.params.id;
    
    // 先取消定时任务
    scheduler.removeReminder(parseInt(id));
    
    const result = await database.deleteReminder(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: '提醒不存在' });
    }
    
    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 立即发送提醒
app.post('/api/reminders/:id/send', async (req, res) => {
  try {
    const id = req.params.id;
    const reminder = await database.getReminderById(id);
    
    if (!reminder) {
      return res.status(404).json({ success: false, message: '提醒不存在' });
    }
    
    const result = await wechat.sendReminder(reminder);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 发送自定义消息
app.post('/api/send', async (req, res) => {
  try {
    const { content, openids } = req.body;
    
    if (!content) {
      return res.status(400).json({ success: false, message: 'content 不能为空' });
    }
    
    const now = new Date();
    const timeStr = now.toLocaleString('zh-CN', { hour12: false });
    const fullContent = `⏰ ${timeStr}\n\n${content}`;
    
    const results = await wechat.sendMessageToAll(fullContent, openids);
    const successCount = results.filter(r => r.success).length;
    
    res.json({
      success: true,
      data: {
        summary: { total: results.length, success: successCount, failed: results.length - successCount },
        results
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== 配置管理 ====================

// 获取配置
app.get('/api/config', async (req, res) => {
  try {
    const config = await database.getAllConfig();
    // 不返回敏感信息
    const safeConfig = { ...config };
    delete safeConfig.WECHAT_SECRET;
    res.json({ success: true, data: safeConfig });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新配置
app.post('/api/config', async (req, res) => {
  try {
    const updates = req.body;
    const results = [];
    
    for (const [key, value] of Object.entries(updates)) {
      const result = await database.setConfig(key, value);
      results.push(result);
    }
    
    // 重置 token 缓存
    if (updates.WECHAT_APPID || updates.WECHAT_SECRET) {
      console.log('微信配置已更新，token 将在下次请求时刷新');
    }
    
    res.json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 测试微信配置
app.post('/api/config/test', async (req, res) => {
  try {
    const result = await wechat.testConfig();
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== 日志 ====================

// 获取发送日志
app.get('/api/logs', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const logs = await database.getLogs(limit);
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== 调度器控制 ====================

// 重新加载定时任务
app.post('/api/scheduler/reload', async (req, res) => {
  try {
    await scheduler.reload();
    res.json({ success: true, message: '定时任务已重新加载' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取调度器状态
app.get('/api/scheduler/status', (req, res) => {
  res.json({ success: true, data: scheduler.getStatus() });
});

// ==================== 前端页面 ====================

// 管理界面
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({ success: false, message: '接口不存在' });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ success: false, message: '服务器内部错误' });
});

// ==================== 启动服务器 ====================

async function startServer() {
  try {
    // 先等待数据库初始化完成
    console.log('📦 正在初始化数据库...');
    await database.ready();
    
    // 启动 HTTP 服务
    app.listen(PORT, () => {
      console.log('\n' + '='.repeat(60));
      console.log('🚀 微信健康提醒服务已启动');
      console.log('='.repeat(60));
      console.log(`📱 管理界面: http://localhost:${PORT}`);
      console.log(`🔧 API 地址: http://localhost:${PORT}/api`);
      console.log(`🔗 微信回调: http://localhost:${PORT}/api/wechat`);
      console.log('='.repeat(60) + '\n');
    });
    
    // 启动定时任务
    await scheduler.start();
    
  } catch (error) {
    console.error('❌ 启动失败:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n正在关闭服务...');
  scheduler.stop();
  database.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n正在关闭服务...');
  scheduler.stop();
  database.close();
  process.exit(0);
});

// 启动
startServer();
