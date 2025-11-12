# AI 旅行规划器（AI Travel Planner）

一个基于 Vue + Express 的智能旅行规划应用。支持 AI 自动生成行程、地图标注、预算汇总与出行建议，并可选接入语音识别与云端数据存储。

## 功能介绍
- AI 生成行程：输入目的地、天数、预算与偏好，生成结构化的每日行程（晨/午/晚/住宿/交通/预算等）。
- 地图展示与标注：基于高德地图显示景点位置；未提供坐标时自动尝试城市内地理编码并自适应视野。
- 预算与建议汇总：总览行程预算、最佳旅行时间、天气与文化提示、应急信息与行前清单等。
- 语音识别（可选）：浏览器原生语音识别；后端可选接入科大讯飞 IAT WebAPI。
- 行程管理（可选）：接入 Supabase 后可保存、查看、更新和删除旅行计划。
- 健康检查与调试：后端提供 `/api/health`，前端可切换真实/模拟数据以便开发。

## 技术栈
- 前端：`Vue 3`、`Vite`、`Pinia`、`Element Plus`、`Axios`
- 地图：`AMap 高德地图 JS API`
- 后端：`Express`、`Axios`、`dotenv`、`cors`
- AI 接口：`通义千问（OpenAI 兼容模式）`，可选 `OpenAI`
- 语音：`浏览器 SpeechRecognition`（原生）/ `科大讯飞 IAT WebSocket`
- 数据：`Supabase`（可选）

## 目录结构
- `src/` 前端源代码（`views/Planner.vue` 行程生成与展示核心页面）
- `src/lib/ai.js` 前端 AI 服务封装（支持模拟数据与真实后端切换）
- `src/components/PlanMap.vue` 地图组件（需要高德地图 Key）
- `server/` 后端源码（Express 路由与配置）
  - `server/index.js` 入口与路由挂载（默认端口 `3001`）
  - `server/routes/ai.js` AI 生成行程接口
  - `server/routes/voice.js` 语音能力（科大讯飞 IAT 配置与鉴权）
  - `server/routes/travel.js` 行程的 CRUD（需 Supabase）
- `docs/images/` 截图目录（请在此添加界面图片）

## 环境配置

### 前端环境变量（根目录 `.env` 或 `.env.local`）
示例：
```
# 后端 AI 服务基础地址（默认代理到 /api/ai）
VITE_API_BASE_URL=http://localhost:3001/api/ai

# 本地开发是否强制使用真实后端（默认使用模拟数据）
VITE_FORCE_REAL_API=true

# 前端请求超时（毫秒）
VITE_AI_REQUEST_TIMEOUT_MS=90000

# 高德地图 Key（至少配置一个）
VITE_AMAP_KEY=你的高德Key
# 兼容旧变量名
VITE_AMAP_API_KEY=你的高德Key

# （可选）前端使用 Supabase
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxxx
```

### 后端环境变量（`server/.env`）
示例：
```
# 服务器端口
PORT=3001

# 选择 AI 服务提供方：qwen 或 openai（默认 qwen）
AI_PROVIDER=qwen

# 通义千问（OpenAI 兼容模式）
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_API_KEY=sk-your-qwen-key
QWEN_MODEL=qwen-turbo

# OpenAI（备用）
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=sk-your-openai-key
OPENAI_MODEL=gpt-3.5-turbo

# 后端请求超时（毫秒）
AI_REQUEST_TIMEOUT_MS=60000

# （可选）科大讯飞语音识别
XUNFEI_APP_ID=your-app-id
XUNFEI_API_KEY=your-api-key
XUNFEI_API_SECRET=your-api-secret

# （可选）Supabase（用于后端 travel 路由）
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=xxxxx
```

## 安装与启动
- 安装依赖：
  - 根目录：`npm install`
  - 后端：`cd server && npm install`
- 启动后端（推荐先启动）：
  - 根目录脚本：`npm run server`
  - 或在 `server/`：`npm run start`
- 启动前端：
  - 根目录：`npm run dev`
- 访问：`http://localhost:5173`（Vite 默认端口）

提示：本地开发默认使用前端内置“模拟数据”。如需连接真实后端，请将前端 `.env` 中 `VITE_FORCE_REAL_API` 设为 `true`，并正确配置 `server/.env`。

## 使用方法
- 在“行程规划”页面输入目的地（如“南京”）、天数（如 3 天）、预算与偏好（如“美食、文化、亲子”），点击“生成行程”。
- 查看返回的行程概要、每日安排、预算与提示，地图将根据地点自动标注并自适应视野。
- 若启用 Supabase，可在“我的行程”中保存、查看与删除行程。
- 语音：在支持 `SpeechRecognition` 的浏览器可直接点击语音按钮；若后端配置了科大讯飞 IAT，将自动使用更稳定的 WebSocket 识别。

## 接口说明（后端）
- `GET /api/health`
  - 返回服务器健康状态与时间戳。
- `POST /api/ai/generate-plan`
  - 请求体：`{ userInput, destination?, duration?, budget?, preferences? }`
  - 返回：`{ success: true, data: { overview, days: [...], budget: {...}, tips: [...], ... }, error? }`
- `GET /api/voice/config`
  - 需要正确配置科大讯飞环境变量，返回前端直连 IAT 所需 `authUrl`。
- `GET /api/travel/trips?userId=xxx`、`POST /api/travel/trips`、`PUT /api/travel/trips/:id`、`DELETE /api/travel/trips/:id`（需 Supabase）

## 常见问题（FAQ）
- 高德地图 `net::ERR_ABORTED` 日志？
  - 常见于地图内部“vdata”接口的中止请求，不影响主要功能，与 AI 生成无关。
- 生成失败如何排查？
  - 前端网络面板检查 `POST /api/ai/generate-plan` 状态与返回 JSON；后端控制台是否有“AI服务配置错误”等提示；确认 `server/.env` 的 `AI_PROVIDER`、API Key 与超时设置是否正确。
- 本地看不到真实数据？
  - 确认前端 `.env` 设置 `VITE_FORCE_REAL_API=true` 并重启前端；后端需已启动且 `VITE_API_BASE_URL` 指向正确服务地址。
- 没有地图或提示“缺少高德地图 Key”？
  - 在前端 `.env` 配置 `VITE_AMAP_KEY`（或 `VITE_AMAP_API_KEY`），并刷新页面。

## 界面图片
- `docs/images/overview.png`：主页/功能总览
- `docs/images/planner_before.png`：行程规划页面（生成前）
- `docs/images/planner_after.png`：行程规划页面（生成后的列表与预算）
- `docs/images/login.png`：登录和注册界面
- `docs/images/record.png`：记录用户行程界面
- `docs/images/retails.png`：记录下的用户行程信息的详细展示

效果图如下：

![功能总览](docs/images/overview.png)
![行程规划](docs/images/planner_before.png)
![行程规划](docs/images/planner_after.png)

![登陆界面](docs/images/login.png)

![行程记录](docs/images/record.png)

![记录详情](docs/images/retails.png)
## Docker镜像拉取

$ docker pull crpi-7yb53subvh4livyv.cn-beijing.personal.cr.aliyuncs.com/all_for_nju/ai_for_travel:[镜像版本号]
