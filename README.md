# 微信健康提醒公众号 🥤

通过微信公众号定时发送喝水、用餐等健康提醒。

![状态](https://img.shields.io/badge/状态-运行中-green)
![平台](https://img.shields.io/badge/平台-微信公众号-blue)
![部署](https://img.shields.io/badge/部署-Vercel-black)

## 功能特性

- 🥤 **喝水提醒**：每天 8:00-22:00 每小时提醒喝水
- 🍱 **午餐提醒**：11:00 提醒午餐要点
- 🍽️ **晚餐提醒**：18:00 提醒晚餐要点
- ➕ **灵活扩展**：支持自定义添加新提醒
- 📱 **手机接收**：微信消息推送，随时随地
- 🆓 **完全免费**：使用测试号 + Vercel 免费托管

## 效果预览

```
⏰ 2024-01-15 11:00:00

🍱 午餐时间到了！

📋 午餐要点：
• 蛋白质：鱼/肉/蛋/豆制品
• 蔬菜：占餐盘1/2
• 主食：米饭/面食适量
• 细嚼慢咽，七分饱即可
• 饭后散步15分钟
```

## 快速开始

### 1️⃣ 申请微信公众号测试号

访问 https://mp.weixin.qq.com/debug/cgi-bin/sandbox?t=sandbox/login

记录以下信息：
- `appID` 和 `appsecret`
- 关注测试号后获取你的 `openid`

### 2️⃣ 部署到 Vercel

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录并部署
vercel login
vercel --prod
```

### 3️⃣ 配置环境变量

在 Vercel 控制台设置：

| 变量名 | 值 |
|--------|-----|
| `WECHAT_APPID` | 你的 appID |
| `WECHAT_SECRET` | 你的 appsecret |
| `WECHAT_OPENID` | 你的 openid |

### 4️⃣ 配置微信公众号

在测试号管理页面填写：
- **URL**: `https://你的域名/api/wechat`
- **Token**: `wechat_remind`

### 5️⃣ 完成！

访问 `https://你的域名/` 查看管理页面

## 添加新提醒

编辑 `config/reminders.json`，添加新的提醒规则：

```json
{
  "id": "exercise_15",
  "name": "运动提醒",
  "type": "daily",
  "time": "15:00",
  "content": "🏃 起来活动一下，保护颈椎！",
  "enabled": true
}
```

然后重新部署：`vercel --prod`

## API 接口

| 接口 | 说明 |
|------|------|
| `GET /` | 管理首页 |
| `GET /api/send` | 立即发送测试消息 |
| `GET /api/send?id=xxx` | 发送指定提醒 |
| `POST /api/cron` | 定时任务触发 |
| `GET /api/manage` | 获取提醒列表 |
| `POST /api/manage` | 添加新提醒 |
| `PUT /api/manage?id=xxx` | 更新提醒 |
| `DELETE /api/manage?id=xxx` | 删除提醒 |

## 定时任务配置

项目已配置 Vercel Cron，每小时自动执行。如需更稳定的定时：

- **腾讯云云函数**：创建定时触发器，对应北京时间 8-22 点
- **GitHub Actions**：使用 `.github/workflows/remind.yml`

详见 [SETUP.md](./SETUP.md)

## 项目结构

```
.
├── api/
│   ├── index.js      # 首页和管理界面
│   ├── wechat.js     # 微信消息接口
│   ├── send.js       # 发送消息 API
│   ├── cron.js       # 定时任务处理
│   └── manage.js     # 提醒管理 API
├── config/
│   └── reminders.json # 提醒配置
├── lib/
│   └── wechat.js     # 微信 API 封装
├── .github/workflows/
│   └── remind.yml    # GitHub Actions 定时任务
├── vercel.json       # Vercel 配置
└── package.json
```

## 常见问题

**Q: 为什么收不到消息？**

A: 请检查：
1. 环境变量设置正确
2. 先给测试号发条消息激活接收权限
3. 访问 `/api/send` 查看错误信息

**Q: 支持多人接收吗？**

A: 支持！在 `WECHAT_OPENID` 中用逗号分隔多个 openid：
```
WECHAT_OPENID=openid1,openid2,openid3
```

**Q: 可以修改提醒内容吗？**

A: 可以！编辑 `config/reminders.json` 后重新部署即可。

## 技术栈

- Node.js
- Vercel Serverless Functions
- 微信公众号 API

## License

MIT

---

有问题或建议？欢迎提出 Issue！
