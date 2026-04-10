/**
 * 微信公众号 API 封装
 */

// 简单的内存缓存（生产环境建议使用 Redis）
const tokenCache = {
  access_token: null,
  expires_time: 0
};

/**
 * 获取 access_token
 */
async function getAccessToken() {
  const now = Date.now();
  
  // 如果缓存有效，直接返回
  if (tokenCache.access_token && now < tokenCache.expires_time) {
    return tokenCache.access_token;
  }
  
  const appid = process.env.WECHAT_APPID;
  const secret = process.env.WECHAT_SECRET;
  
  if (!appid || !secret) {
    throw new Error('缺少 WECHAT_APPID 或 WECHAT_SECRET 环境变量');
  }
  
  const axios = require('axios');
  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appid}&secret=${secret}`;
  
  try {
    const response = await axios.get(url);
    const data = response.data;
    
    if (data.access_token) {
      tokenCache.access_token = data.access_token;
      // 提前 5 分钟过期
      tokenCache.expires_time = now + (data.expires_in - 300) * 1000;
      return data.access_token;
    } else {
      throw new Error(`获取 access_token 失败: ${JSON.stringify(data)}`);
    }
  } catch (error) {
    console.error('获取 access_token 错误:', error.message);
    throw error;
  }
}

/**
 * 发送模板消息
 * @param {string} openid - 接收者openid
 * @param {string} templateId - 模板ID（可选，如未提供则使用客服消息）
 * @param {object} data - 模板数据
 */
async function sendTemplateMessage(openid, templateId, data) {
  const accessToken = await getAccessToken();
  const axios = require('axios');
  
  const url = `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`;
  
  const payload = {
    touser: openid,
    template_id: templateId,
    data: data
  };
  
  try {
    const response = await axios.post(url, payload);
    return response.data;
  } catch (error) {
    console.error('发送模板消息失败:', error.message);
    throw error;
  }
}

/**
 * 发送客服文本消息（更简单，无需申请模板）
 * @param {string} openid - 接收者openid
 * @param {string} content - 消息内容
 */
async function sendTextMessage(openid, content) {
  const accessToken = await getAccessToken();
  const axios = require('axios');
  
  const url = `https://api.weixin.qq.com/cgi-bin/message/custom/send?access_token=${accessToken}`;
  
  const payload = {
    touser: openid,
    msgtype: 'text',
    text: {
      content: content
    }
  };
  
  try {
    const response = await axios.post(url, payload);
    const result = response.data;
    
    if (result.errcode !== 0) {
      console.error('发送消息失败:', result);
      throw new Error(`发送失败: ${result.errmsg}`);
    }
    
    return result;
  } catch (error) {
    console.error('发送文本消息失败:', error.message);
    throw error;
  }
}

/**
 * 发送消息给多个用户
 * @param {string[]} openids - 接收者openid列表
 * @param {string} content - 消息内容
 */
async function sendMessageToMultiple(openids, content) {
  const results = [];
  
  for (const openid of openids) {
    try {
      const result = await sendTextMessage(openid, content);
      results.push({ openid, success: true, result });
    } catch (error) {
      results.push({ openid, success: false, error: error.message });
    }
    
    // 避免请求过快，添加小延迟
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return results;
}

/**
 * 验证微信服务器配置（首次配置 URL 时使用）
 * @param {string} token - 配置的 token
 * @param {object} query - 查询参数 {signature, timestamp, nonce, echostr}
 */
function verifySignature(token, query) {
  const crypto = require('crypto');
  const { signature, timestamp, nonce, echostr } = query;
  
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

module.exports = {
  getAccessToken,
  sendTemplateMessage,
  sendTextMessage,
  sendMessageToMultiple,
  verifySignature
};
