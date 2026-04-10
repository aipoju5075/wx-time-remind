/**
 * 微信服务器验证接口
 * 用于配置公众号 URL 时验证服务器
 */

const { verifySignature } = require('../lib/wechat');

// 配置的 Token，需与微信公众号后台一致
const TOKEN = process.env.WECHAT_TOKEN || 'wechat_remind';

module.exports = async (req, res) => {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  // GET 请求：微信服务器验证
  if (req.method === 'GET') {
    const { signature, timestamp, nonce, echostr } = req.query;
    
    console.log('收到验证请求:', { signature, timestamp, nonce, echostr });
    
    if (!signature || !timestamp || !nonce || !echostr) {
      return res.status(400).json({ error: '缺少必要参数' });
    }
    
    const isValid = verifySignature(TOKEN, { signature, timestamp, nonce, echostr });
    
    if (isValid) {
      console.log('验证成功');
      // 必须原样返回 echostr
      return res.send(echostr);
    } else {
      console.log('验证失败');
      return res.status(403).send('验证失败');
    }
  }
  
  // POST 请求：接收微信消息推送（可选，用于回复用户消息）
  if (req.method === 'POST') {
    // 这里可以处理用户发送的消息
    // 例如：用户发送"提醒"，回复帮助信息
    
    const xmlData = req.body;
    console.log('收到消息:', xmlData);
    
    // 简单回复（如需完整功能，需要解析 XML）
    res.setHeader('Content-Type', 'application/xml');
    res.send(`<xml>
      <ToUserName><![CDATA[${req.query.openid || ''}]]></ToUserName>
      <FromUserName><![CDATA[${req.query.appid || ''}]]></FromUserName>
      <CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime>
      <MsgType><![CDATA[text]]></MsgType>
      <Content><![CDATA[你好！我是健康提醒助手，会定时提醒你喝水和用餐~]]></Content>
    </xml>`);
  }
  
  return res.status(405).json({ error: '方法不允许' });
};
