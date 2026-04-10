/**
 * 微信公众号 API 封装（服务端版本）
 */
const axios = require('axios');
const database = require('./database');

// 内存缓存 access_token
let tokenCache = {
  access_token: null,
  expires_time: 0
};

/**
 * 获取配置
 */
async function getWechatConfig() {
  const appid = await database.getConfig('WECHAT_APPID');
  const secret = await database.getConfig('WECHAT_SECRET');
  const openid = await database.getConfig('WECHAT_OPENID');
  
  return {
    appid,
    secret,
    openids: openid ? openid.split(',').map(id => id.trim()).filter(Boolean) : []
  };
}

/**
 * 获取 access_token
 */
async function getAccessToken() {
  const now = Date.now();
  
  // 如果缓存有效，直接返回
  if (tokenCache.access_token && now < tokenCache.expires_time) {
    return tokenCache.access_token;
  }
  
  const config = await getWechatConfig();
  
  if (!config.appid || !config.secret) {
    throw new Error('缺少微信配置：请先设置 APPID 和 SECRET');
  }
  
  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${config.appid}&secret=${config.secret}`;
  
  try {
    const response = await axios.get(url);
    const data = response.data;
    
    if (data.access_token) {
      tokenCache.access_token = data.access_token;
      // 提前 5 分钟过期
      tokenCache.expires_time = now + (data.expires_in - 300) * 1000;
      console.log('✅ 获取 access_token 成功');
      return data.access_token;
    } else {
      throw new Error(`获取 access_token 失败: ${JSON.stringify(data)}`);
    }
  } catch (error) {
    console.error('❌ 获取 access_token 错误:', error.message);
    throw error;
  }
}

/**
 * 发送客服文本消息
 * @param {string} openid - 接收者openid
 * @param {string} content - 消息内容
 */
async function sendTextMessage(openid, content) {
  const accessToken = await getAccessToken();
  
  const url = `https://api.weixin.qq.com/cgi-bin/message/custom/send?access_token=${accessToken}`;
  
  const payload = {
    touser: openid,
    msgtype: 'text',
    text: { content }
  };
  
  try {
    const response = await axios.post(url, payload);
    const result = response.data;
    
    if (result.errcode !== 0) {
      throw new Error(result.errmsg || '发送失败');
    }
    
    return result;
  } catch (error) {
    throw error;
  }
}

/**
 * 发送消息给多个用户
 * @param {string} content - 消息内容
 * @param {string[]} specificOpenids - 指定接收者（可选）
 */
async function sendMessageToAll(content, specificOpenids = null) {
  const config = await getWechatConfig();
  const openids = specificOpenids || config.openids;
  
  if (openids.length === 0) {
    throw new Error('没有配置接收者 OPENID');
  }
  
  const results = [];
  
  for (const openid of openids) {
    try {
      const result = await sendTextMessage(openid, content);
      results.push({ openid, success: true, result });
      console.log(`✅ 消息发送成功: ${openid.substring(0, 10)}...`);
    } catch (error) {
      results.push({ openid, success: false, error: error.message });
      console.error(`❌ 消息发送失败: ${openid.substring(0, 10)}... - ${error.message}`);
    }
    
    // 避免请求过快
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return results;
}

/**
 * 发送提醒消息（带日志）
 * @param {object} reminder - 提醒对象
 */
async function sendReminder(reminder) {
  const now = new Date();
  const timeStr = now.toLocaleString('zh-CN', { hour12: false });
  const fullContent = `⏰ ${timeStr}\n\n${reminder.content}`;
  
  try {
    const results = await sendMessageToAll(fullContent);
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;
    
    // 记录日志
    await database.addLog({
      reminder_id: reminder.id,
      reminder_name: reminder.name,
      content: reminder.content,
      status: failCount === 0 ? 'success' : (successCount > 0 ? 'partial' : 'failed'),
      message: `成功: ${successCount}, 失败: ${failCount}`
    });
    
    return {
      success: true,
      summary: { total: results.length, success: successCount, failed: failCount },
      results
    };
  } catch (error) {
    // 记录失败日志
    await database.addLog({
      reminder_id: reminder.id,
      reminder_name: reminder.name,
      content: reminder.content,
      status: 'error',
      message: error.message
    });
    
    throw error;
  }
}

/**
 * 测试配置是否正确
 */
async function testConfig() {
  try {
    const config = await getWechatConfig();
    
    if (!config.appid || !config.secret) {
      return { valid: false, message: '缺少 APPID 或 SECRET 配置' };
    }
    
    if (config.openids.length === 0) {
      return { valid: false, message: '缺少 OPENID 配置' };
    }
    
    // 尝试获取 access_token
    await getAccessToken();
    
    return { 
      valid: true, 
      message: '配置正确',
      openids: config.openids.length
    };
  } catch (error) {
    return { valid: false, message: error.message };
  }
}

module.exports = {
  getWechatConfig,
  getAccessToken,
  sendTextMessage,
  sendMessageToAll,
  sendReminder,
  testConfig
};
