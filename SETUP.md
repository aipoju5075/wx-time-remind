# 快速设置指南

## 📱 第一步：申请微信公众号测试号

1. **访问测试号申请页面**
   - 打开：https://mp.weixin.qq.com/debug/cgi-bin/sandbox?t=sandbox/login
   - 微信扫码登录

2. **记录重要信息**
   ```
   appID:     wx1234567890abcdef
   appsecret: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

3. **关注测试号**
   - 扫描页面上的二维码关注测试公众号
   - 下拉找到「用户信息」，记录你的 `openid`
   - 如果有家人朋友也需要提醒，让他们扫码关注并记录 openid

---

## 🚀 第二步：部署到 Vercel（推荐）

### 2.1 准备工作

1. **安装 Node.js**（如未安装）
   - 访问 https://nodejs.org/ 下载安装 LTS 版本

2. **安装 Vercel CLI**
   ```bash
   npm i -g vercel
   ```

3. **注册 Vercel 账号**
   - 访问 https://vercel.com/signup
   - 建议用 GitHub 账号登录（一键导入代码）

### 2.2 部署项目

1. **进入项目目录**
   ```bash
   cd wechat-health-reminder
   ```

2. **登录 Vercel**
   ```bash
   vercel login
   ```

3. **部署**
   ```bash
   vercel --prod
   ```
   - 按提示选择项目设置
   - 部署完成后会显示域名，如 `https://wechat-remind-xxxxx.vercel.app`

### 2.3 配置环境变量

1. **打开 Vercel 控制台**
   ```bash
   vercel
   ```
   - 浏览器会自动打开项目控制台

2. **进入 Settings → Environment Variables**

3. **添加以下变量**：

   | 变量名 | 值 | 说明 |
   |--------|-----|------|
   | `WECHAT_APPID` | wx1234567890abcdef | 你的公众号 appID |
   | `WECHAT_SECRET` | xxxxxxxxxxxxxxxx | 你的公众号 appsecret |
   | `WECHAT_OPENID` | openid1,openid2 | 接收者的 openid，多个用逗号分隔 |
   | `WECHAT_TOKEN` | wechat_remind | 自定义 Token |
   | `CRON_SECRET` | 随机字符串 | 定时任务安全密钥（可选）|

4. **重新部署**
   ```bash
   vercel --prod
   ```

---

## 🔗 第三步：配置微信公众号

1. **打开测试号管理页面**
   - https://mp.weixin.qq.com/debug/cgi-bin/sandbox?t=sandbox/login

2. **填写接口配置信息**
   - **URL**: `https://你的域名/api/wechat`
     - 例如：`https://wechat-remind-xxxxx.vercel.app/api/wechat`
   - **Token**: `wechat_remind`（与环境变量一致）

3. **点击「提交」**
   - 如果显示「配置成功」，说明服务器连接正常
   - 如果失败，检查：
     - 域名是否正确
     - 环境变量是否设置
     - Vercel 是否重新部署

---

## ✅ 第四步：测试

### 4.1 访问首页
打开 `https://你的域名/`，应该能看到提醒列表页面

### 4.2 测试发送消息
1. 点击页面上的「发送测试消息」
2. 或直接在浏览器访问：
   ```
   https://你的域名/api/send
   ```
3. 检查微信是否收到消息

### 4.3 手动触发指定提醒
```
https://你的域名/api/send?id=lunch_11
```

---

## ⏰ 第五步：配置定时任务（自动发送）

### 方案 A：Vercel Cron（推荐，免费）

已在 `vercel.json` 中配置，部署后自动生效：
- 每小时整点自动调用 `/api/cron`
- 检查当前时间是否有提醒需要发送

**注意**：Vercel Cron 在 Hobby 套餐有执行时长限制，如需要更稳定的定时，使用方案 B。

### 方案 B：腾讯云云函数（国内更稳定）

1. **注册腾讯云账号**
   - https://console.cloud.tencent.com/

2. **创建云函数**
   - 进入「云函数」服务
   - 新建函数，选择「自定义创建」
   - 运行环境：Node.js 16+
   - 将 `api/cron.js` 代码复制进去

3. **配置触发器**
   - 添加「定时触发器」
   - 触发周期：`0 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14 * * *`
   - 对应北京时间 8:00-22:00 每小时

4. **配置环境变量**
   - 与 Vercel 相同

### 方案 C：GitHub Actions（备选）

如需使用，编辑 `.github/workflows/remind.yml`：
1. 在 GitHub 仓库 Settings → Secrets 添加：
   - `VERCEL_URL`: 你的 Vercel 域名
   - `CRON_SECRET`: 与 Vercel 环境变量一致

2. 启用 Actions：
   - GitHub 仓库 → Actions → 启用 Workflows

---

## 📝 添加新的提醒

### 方法 1：修改配置文件（推荐）

编辑 `config/reminders.json`，添加新条目：

```json
{
  "id": "exercise_16",
  "name": "运动提醒",
  "type": "daily",
  "time": "16:00",
  "content": "🏃 坐了一下午了，起来运动一下吧！\n• 伸展四肢\n• 眺望远方\n• 走动5分钟",
  "enabled": true
}
```

然后重新部署：
```bash
vercel --prod
```

### 方法 2：使用管理 API

添加提醒：
```bash
curl -X POST "https://你的域名/api/manage" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-admin-key" \
  -d '{
    "name": "眼保健操",
    "time": "15:30",
    "content": "👀 眼睛累了，做一套眼保健操吧！"
  }'
```

列出所有提醒：
```bash
curl "https://你的域名/api/manage"
```

---

## 🐛 常见问题

### 1. 收不到消息

**检查清单**：
- [ ] 环境变量设置正确
- [ ] openid 是否正确（关注测试号后才能获取）
- [ ] 访问 `/api/send` 看是否有错误提示
- [ ] Vercel 日志（Dashboard → Functions）查看详细错误

### 2. 提示 "请求成功但用户拒收"

- 用户需要先给公众号发送任意消息，才能接收主动推送
- 或者 48 小时内没有与公众号互动
- **解决方法**：先给测试号发条消息「你好」，再测试

### 3. 定时任务不执行

- Vercel Hobby 套餐的 Cron 可能有延迟
- 检查 Vercel Dashboard → Cron Jobs 是否启用
- 考虑使用腾讯云云函数更稳定

### 4. 修改配置后没生效

- 需要重新部署 `vercel --prod`
- Vercel 会重新读取配置文件

---

## 📚 参考文档

- [微信公众号测试号申请](https://mp.weixin.qq.com/debug/cgi-bin/sandbox?t=sandbox/login)
- [Vercel 文档](https://vercel.com/docs)
- [微信公众号客服消息 API](https://developers.weixin.qq.com/doc/offiaccount/Message_Management/Service_Center_messages.html)

---

## 💡 进阶建议

1. **使用数据库**：Vercel + MongoDB Atlas 可以存储更多用户数据
2. **自定义模板**：申请微信模板消息，让提醒更美观
3. **添加订阅功能**：让朋友也能扫码订阅提醒
4. **网页管理后台**：开发可视化界面管理提醒

遇到问题欢迎提问！
