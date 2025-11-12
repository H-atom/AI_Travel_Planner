const express = require('express')
const axios = require('axios')

const router = express.Router()

// AI服务配置 - 支持多种AI模型
const AI_CONFIG = {
  // 通义千问配置
  qwen: {
    // 使用通义千问的 OpenAI 兼容模式接口，避免404
    // 文档参考：https://help.aliyun.com/zh/dashscope/developer-reference/compatible-openai-api
    baseURL: process.env.QWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: process.env.QWEN_API_KEY,
    model: process.env.QWEN_MODEL || 'qwen-turbo'
  },
  // OpenAI配置（备用）
  openai: {
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
  }
}

// 当前使用的AI服务
const AI_PROVIDER = process.env.AI_PROVIDER || 'qwen'

// （已移除快速模式缓存以回退至原始逻辑）

// 通用AI调用函数
async function callAI(messages, options = {}) {
  const config = AI_CONFIG[AI_PROVIDER]
  if (!config || !config.apiKey) {
    throw new Error(`AI服务配置错误: ${AI_PROVIDER}`)
  }

  const payload = {
    model: config.model,
    messages: messages,
    max_tokens: options.maxTokens || 3000,
    temperature: options.temperature || 0.7
  }

  const timeoutMs = Number(options.timeoutMs || process.env.AI_REQUEST_TIMEOUT_MS || 60000)

  // 根据不同AI服务调整请求格式
  if (AI_PROVIDER === 'qwen') {
    // 通义千问API格式
    const response = await axios.post(`${config.baseURL}/chat/completions`, payload, {
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: timeoutMs
    })
    return response.data?.choices?.[0]?.message?.content || ''
  } else if (AI_PROVIDER === 'openai') {
    // OpenAI API格式
    const response = await axios.post(`${config.baseURL}/chat/completions`, payload, {
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: timeoutMs
    })
    return response.data?.choices?.[0]?.message?.content || ''
  }
  
  throw new Error(`不支持的AI服务: ${AI_PROVIDER}`)
}

// -------------- 响应解析与规范化工具 --------------
function stripCodeFences(text = '') {
  return text
    .replace(/```json\n?/gi, '')
    .replace(/```\n?/g, '')
}

function removeComments(text = '') {
  // 移除单行 // 注释 和 多行 /* */ 注释
  return text
    .replace(/\/\/[^\\n]*\\n/g, '\\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
}

function removeTrailingCommas(text = '') {
  // 移除对象或数组末尾多余逗号，例如 {"a":1,} 或 [1,2,]
  return text
    .replace(/,\s*([}\]])/g, '$1')
}

function extractJsonBlock(text = '') {
  // 尝试提取第一个完整的大括号JSON块
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start !== -1 && end !== -1 && end > start) {
    return text.slice(start, end + 1)
  }
  return text
}

function parseJsonLenient(raw = '') {
  // 逐步清理并尽力解析为JSON
  const cleaned = removeTrailingCommas(removeComments(stripCodeFences(raw))).trim()
  const maybeJson = extractJsonBlock(cleaned)
  try {
    return JSON.parse(maybeJson)
  } catch (e) {
    // 再尝试一次：仅保留可打印字符，去除异常控制符
    const printable = maybeJson.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    return JSON.parse(printable)
  }
}

function ensureString(val, fallback = '') {
  if (val === null || val === undefined) return fallback
  if (typeof val === 'string') return val
  try { return JSON.stringify(val) } catch { return String(val) }
}

function ensureNumber(val, fallback = null) {
  if (val === null || val === undefined || Number.isNaN(val)) return fallback
  const num = typeof val === 'number' ? val : Number(val)
  return Number.isFinite(num) ? num : fallback
}

function ensureSection(section) {
  return {
    time: ensureString(section?.time, ''),
    activity: ensureString(section?.activity, ''),
    location: ensureString(section?.location, ''),
    cost: ensureString(section?.cost, ''),
    tips: ensureString(section?.tips, ''),
    // 经纬度（若AI已提供），优先扁平字段，其次 coords/geo
    lng: ensureNumber(section?.lng ?? section?.lon ?? section?.longitude ?? section?.coords?.lng ?? section?.geo?.lng, null),
    lat: ensureNumber(section?.lat ?? section?.latitude ?? section?.coords?.lat ?? section?.geo?.lat, null)
  }
}

function normalizeDay(dayObj) {
  const dayNum = Number(dayObj?.day) || 1
  return {
    day: dayNum,
    title: ensureString(dayObj?.title, `第${dayNum}天`),
    date: ensureString(dayObj?.date, ''),
    morning: ensureSection(dayObj?.morning || {}),
    afternoon: ensureSection(dayObj?.afternoon || {}),
    evening: ensureSection(dayObj?.evening || {}),
    accommodation: {
      name: ensureString(dayObj?.accommodation?.name, ''),
      type: ensureString(dayObj?.accommodation?.type, ''),
      location: ensureString(dayObj?.accommodation?.location, ''),
      price: ensureString(dayObj?.accommodation?.price, ''),
      features: ensureString(dayObj?.accommodation?.features, ''),
      lng: ensureNumber(dayObj?.accommodation?.lng ?? dayObj?.accommodation?.lon ?? dayObj?.accommodation?.longitude ?? dayObj?.accommodation?.coords?.lng ?? dayObj?.accommodation?.geo?.lng, null),
      lat: ensureNumber(dayObj?.accommodation?.lat ?? dayObj?.accommodation?.latitude ?? dayObj?.accommodation?.coords?.lat ?? dayObj?.accommodation?.geo?.lat, null)
    },
    transport: ensureString(dayObj?.transport, ''),
    dailyBudget: ensureString(dayObj?.dailyBudget, '')
  }
}

function ensurePlanSchema(data, rawText = '') {
  // 组装为前端要求的结构
  const days = Array.isArray(data?.days) ? data.days.map(normalizeDay) : []
  const tips = Array.isArray(data?.tips) ? data.tips.map(t => ensureString(t, '')) : []

  return {
    destination: ensureString(data?.destination, ''),
    geo: {
      lng: ensureNumber(data?.geo?.lng ?? data?.destinationGeo?.lng ?? data?.destinationCoords?.lng, null),
      lat: ensureNumber(data?.geo?.lat ?? data?.destinationGeo?.lat ?? data?.destinationCoords?.lat, null)
    },
    duration: Number(data?.duration) || (Array.isArray(data?.days) ? data.days.length : 0),
    overview: ensureString(data?.overview, ''),
    days,
    budget: {
      transportation: {
        flight: ensureString(data?.budget?.transportation?.flight, ''),
        local: ensureString(data?.budget?.transportation?.local, ''),
        total: ensureString(data?.budget?.transportation?.total, '')
      },
      accommodation: {
        perNight: ensureString(data?.budget?.accommodation?.perNight, ''),
        totalNights: ensureString(data?.budget?.accommodation?.totalNights, ''),
        total: ensureString(data?.budget?.accommodation?.total, '')
      },
      meals: {
        perDay: ensureString(data?.budget?.meals?.perDay, ''),
        total: ensureString(data?.budget?.meals?.total, '')
      },
      activities: {
        tickets: ensureString(data?.budget?.activities?.tickets, ''),
        entertainment: ensureString(data?.budget?.activities?.entertainment, ''),
        total: ensureString(data?.budget?.activities?.total, '')
      },
      shopping: ensureString(data?.budget?.shopping, ''),
      emergency: ensureString(data?.budget?.emergency, ''),
      totalBudget: ensureString(data?.budget?.totalBudget, '')
    },
    tips,
    bestTime: ensureString(data?.bestTime, ''),
    weather: ensureString(data?.weather, ''),
    culture: ensureString(data?.culture, ''),
    emergency: {
      contacts: ensureString(data?.emergency?.contacts, ''),
      hospitals: ensureString(data?.emergency?.hospitals, ''),
      embassy: ensureString(data?.emergency?.embassy, '')
    },
    packing: Array.isArray(data?.packing) ? data.packing.map(p => ensureString(p, '')) : [] ,
    rawResponse: rawText
  }
}

function parsePlanResponseToSchema(resultText) {
  // 首先尝试严格解析
  try {
    const strict = JSON.parse(stripCodeFences(resultText))
    return ensurePlanSchema(strict, resultText)
  } catch {}
  // 宽松解析：移除注释/末尾逗号/代码块
  try {
    const lenient = parseJsonLenient(resultText)
    return ensurePlanSchema(lenient, resultText)
  } catch {}
  // 兜底：尝试从文本中提取JSON块
  try {
    const block = extractJsonBlock(resultText)
    const parsed = parseJsonLenient(block)
    return ensurePlanSchema(parsed, resultText)
  } catch {}
  // 最终兜底：返回空骨架+原始文本
  return ensurePlanSchema({}, resultText)
}

// 出行规划专业提示词模板
const TRAVEL_PROMPT_TEMPLATE = {
  system: `你是一位资深的旅行规划专家，拥有丰富的全球旅行经验和专业的行程设计能力。你的任务是根据用户需求，制定详细、实用、个性化的旅行计划。

核心能力：
- 深度了解全球各地的旅游资源、文化特色、最佳旅行时间
- 精准的预算控制和成本优化建议
- 个性化行程定制，满足不同类型旅行者需求
- 实用的旅行贴士和安全建议

输出要求：
1. 必须严格按照指定的JSON格式返回
2. 内容要详实、具体、可操作
3. 预算估算要准确合理
4. 考虑季节、天气、当地节假日等因素
5. 提供备选方案和应急建议

重要：你必须严格按照示例格式返回JSON数据，不要添加任何代码块标记、注释或额外说明。`,

  user: (userInput, destination, duration, budget, preferences) => `
请根据以下用户需求，生成一份专业的旅行规划方案：

【用户需求】
${userInput}

【详细信息】
${destination ? `目的地：${destination}` : ''}
${duration ? `行程天数：${duration}天` : ''}
${budget ? `预算范围：${budget}元` : ''}
${preferences ? `特殊偏好：${JSON.stringify(preferences)}` : ''}

【输出格式要求】
你必须严格按照以下JSON结构返回，不要包含任何代码块标记、注释或额外说明：

{
  "destination": "目的地城市（必须与上文目的地完全一致，例如：北京市）",
  "geo": { "lng": 116.4074, "lat": 39.9042 },
  "duration": ${duration || '行程天数数字'},
  "overview": "行程总览描述，包含亮点和特色",
  "days": [
    {
      "day": 1,
      "title": "第一天标题",
      "date": "具体日期（如果可推算）",
      "morning": {
        "time": "09:00-12:00",
        "activity": "上午活动详情",
        "location": "具体地点",
        "cost": "预估费用",
        "tips": "实用提示",
        "lng": 116.3975,
        "lat": 39.9087
      },
      "afternoon": {
        "time": "14:00-17:00", 
        "activity": "下午活动详情",
        "location": "具体地点",
        "cost": "预估费用",
        "tips": "实用提示",
        "lng": 116.4000,
        "lat": 39.9100
      },
      "evening": {
        "time": "18:00-21:00",
        "activity": "晚上活动详情", 
        "location": "具体地点",
        "cost": "预估费用",
        "tips": "实用提示",
        "lng": 116.4050,
        "lat": 39.9120
      },
      "accommodation": {
        "name": "推荐住宿名称",
        "type": "酒店类型",
        "location": "住宿位置",
        "price": "每晚价格",
        "features": "住宿特色",
        "lng": 116.4200,
        "lat": 39.9150
      },
      "transport": "当日交通安排",
      "dailyBudget": "当日预算小计"
    }
  ],
  "budget": {
    "transportation": {
      "flight": "往返机票费用",
      "local": "当地交通费用",
      "total": "交通总费用"
    },
    "accommodation": {
      "perNight": "每晚住宿费用",
      "totalNights": "总住宿天数", 
      "total": "住宿总费用"
    },
    "meals": {
      "perDay": "每日餐饮费用",
      "total": "餐饮总费用"
    },
    "activities": {
      "tickets": "门票费用",
      "entertainment": "娱乐费用",
      "total": "活动总费用"
    },
    "shopping": "购物预算",
    "emergency": "应急备用金",
    "totalBudget": "总预算"
  },
  "tips": [
    "实用旅行贴士1",
    "实用旅行贴士2", 
    "实用旅行贴士3"
  ],
  "bestTime": "最佳旅行时间建议",
  "weather": "天气情况说明",
  "culture": "文化注意事项",
  "emergency": {
    "contacts": "紧急联系方式",
    "hospitals": "当地医院信息",
    "embassy": "领事馆信息"
  },
  "packing": [
    "必备物品1",
    "必备物品2"
  ]
}

请确保：
1. 严格城市约束：所有活动与住宿的 "location" 必须位于目的地城市（例如：北京市），避免出现其他城市地点；地点名称需可地理编码（包含具体地标或区/街道名称），避免泛指如“市中心”“景区”。
2. 严格天数约束："days" 数组长度必须严格等于行程天数（${duration || 'N'}），不得多也不得少。
3. 严格目的地一致：返回的 "destination" 必须与输入目的地一致（例如：${destination || '指定城市'}），"overview" 中也需体现该城市。
4. 时间与交通合理：考虑通勤时间，安排相邻或同区景点，避免来回奔波。
5. 预算明确：费用以人民币计，给出门票/餐饮/交通等明细及合计。
6. 表达具体：活动需明确具体地点与活动内容，不得使用笼统描述。
7. 仅返回JSON：不要添加任何代码块标记、注释或额外说明。
8. 文本简约：各字段尽量简洁，避免长段；单字段不超过60字；overview 控制在 2-3 句；tips 每条不超过20字。
9. 坐标要求：必须为目的地城市和每个游玩地点生成经度(lng)与纬度(lat)数值；顶层使用 "geo" 字段提供城市中心坐标；各时段(morning/afternoon/evening)与住宿(accommodation)对象内提供对应地点的 lng/lat；坐标尽量精确到景点或酒店门口。`
}

// 回退：移除快速模式提示词追加逻辑，使用原始模板

// 生成旅行计划
router.post('/generate-plan', async (req, res) => {
  try {
    const { userInput, destination, duration, budget, preferences } = req.body
    
    if (!userInput) {
      return res.status(400).json({ 
        error: 'User input is required',
        type: 'validation_error',
        code: 'MISSING_INPUT'
      })
    }

    // 回退：移除服务端缓存命中逻辑

    // 构建消息
    const messages = [
      {
        role: 'system',
        content: TRAVEL_PROMPT_TEMPLATE.system
      },
      {
        role: 'user', 
        content: TRAVEL_PROMPT_TEMPLATE.user(userInput, destination, duration, budget, preferences)
      }
    ]

    // 调用AI生成计划
    const timeoutMs = Number(process.env.AI_REQUEST_TIMEOUT_MS) || 100000
    // 根据行程天数动态控制输出长度，加快响应（更保守，以避免超时）
    const desiredDays = Number(duration) || 3
    const maxTokens = Math.min(2000, 900 + desiredDays * 250)
    const result = await callAI(messages, {
      maxTokens,
      temperature: 0.3,
      timeoutMs
    })

    // 解析并规范化为前端所需结构
    const planData = parsePlanResponseToSchema(result)

    res.json({
      success: true,
      data: planData,
      provider: AI_PROVIDER,
      model: AI_CONFIG[AI_PROVIDER]?.model,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('生成旅行计划失败:', error)
    
    let errorResponse = {
      error: 'Failed to generate travel plan',
      type: 'generation_error',
      code: 'GENERATION_FAILED',
      provider: AI_PROVIDER
    }
    
    // 根据错误类型提供更具体的信息
    if (error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT') {
      errorResponse.error = 'Connection error.'
      errorResponse.type = 'network_error'
      errorResponse.code = error.code
    } else if (error.code === 'ECONNABORTED' || (typeof error.message === 'string' && error.message.includes('timeout'))) {
      errorResponse.error = 'AI request timeout'
      errorResponse.type = 'timeout_error'
      errorResponse.code = 'REQUEST_TIMEOUT'
    } else if (error.response?.status === 401) {
      errorResponse.error = 'Invalid API key'
      errorResponse.type = 'auth_error'
      errorResponse.code = 'INVALID_KEY'
    } else if (error.response?.status === 429) {
      errorResponse.error = 'Rate limit exceeded'
      errorResponse.type = 'rate_limit_error'
      errorResponse.code = 'RATE_LIMIT'
    } else if (error.message?.includes('AI服务配置错误')) {
      errorResponse.error = error.message
      errorResponse.type = 'config_error'
      errorResponse.code = 'CONFIG_ERROR'
    }
    
    res.status(500).json(errorResponse)
  }
})

// AI健康检查 - 支持多种AI服务
router.get('/key-health', async (req, res) => {
  try {
    const config = AI_CONFIG[AI_PROVIDER]
    if (!config || !config.apiKey) {
      return res.status(400).json({
        ok: false,
        message: `AI服务配置错误: ${AI_PROVIDER}`,
        provider: AI_PROVIDER
      })
    }

    // 使用通用AI调用函数进行健康检查
    const testMessages = [
      { role: 'user', content: 'ping' }
    ]
    
    const result = await callAI(testMessages, {
      maxTokens: 10,
      temperature: 0
    })

    res.json({
      ok: true,
      provider: AI_PROVIDER,
      model: config.model,
      response: result.substring(0, 50) + (result.length > 50 ? '...' : ''),
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('AI健康检查失败:', error)
    res.status(400).json({
      ok: false,
      provider: AI_PROVIDER,
      message: error.message,
      code: error.code || error.response?.status,
      timestamp: new Date().toISOString()
    })
  }
})

module.exports = router