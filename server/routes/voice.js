const express = require('express')
const axios = require('axios')
const crypto = require('crypto')

const router = express.Router()

// 科大讯飞语音识别配置
const XUNFEI_APP_ID = process.env.XUNFEI_APP_ID
const XUNFEI_API_KEY = process.env.XUNFEI_API_KEY
const XUNFEI_API_SECRET = process.env.XUNFEI_API_SECRET

// 生成科大讯飞 IAT 认证URL（语音听写 WebAPI）
function generateXunfeiAuthUrl() {
  // 语音听写使用 iat-api.xfyun.cn
  const host = 'iat-api.xfyun.cn'
  const date = new Date().toUTCString()
  const algorithm = 'hmac-sha256'
  const headers = 'host date request-line'

  // 参考官方文档：签名原文为 host + date + request-line
  const signatureOrigin = `host: ${host}\ndate: ${date}\nGET /v2/iat HTTP/1.1`
  const signatureSha = crypto
    .createHmac('sha256', XUNFEI_API_SECRET)
    .update(signatureOrigin)
    .digest('base64')

  const authorization = `api_key="${XUNFEI_API_KEY}", algorithm="${algorithm}", headers="${headers}", signature="${signatureSha}"`

  // 生成用于前端直连的 wss 地址
  return `wss://iat-api.xfyun.cn/v2/iat?authorization=${encodeURIComponent(authorization)}&date=${encodeURIComponent(date)}&host=${host}`
}

// 获取语音识别配置
router.get('/config', (req, res) => {
  try {
    if (!XUNFEI_APP_ID || !XUNFEI_API_KEY || !XUNFEI_API_SECRET) {
      return res.status(501).json({ 
        error: 'Voice recognition not configured',
        message: '科大讯飞API配置未完成'
      })
    }

    const authUrl = generateXunfeiAuthUrl()
    
    res.json({
      provider: 'xunfei',
      appId: XUNFEI_APP_ID,
      authUrl: authUrl,
      supported: true
    })
  } catch (error) {
    console.error('Error generating voice config:', error)
    res.status(500).json({ 
      error: 'Failed to generate voice configuration',
      message: error.message 
    })
  }
})

// 处理语音识别结果（WebSocket客户端会直接连接讯飞，这里处理后续逻辑）
router.post('/process-result', async (req, res) => {
  try {
    const { text, sessionId } = req.body
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' })
    }

    // 这里可以添加对语音识别结果的后续处理
    // 例如：语义分析、意图识别、与AI规划结合等
    
    res.json({
      success: true,
      text: text,
      processed: true,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error processing voice result:', error)
    res.status(500).json({ 
      error: 'Failed to process voice result',
      message: error.message 
    })
  }
})

// 文本转语音（TTS）服务
router.post('/text-to-speech', async (req, res) => {
  try {
    const { text, lang = 'zh-CN' } = req.body
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' })
    }

    // 这里可以集成TTS服务
    // 由于TTS通常需要客户端直接处理，这里返回建议的配置
    
    res.json({
      success: true,
      message: 'TTS service recommendation',
      suggestion: 'Use browser native SpeechSynthesis API or integrate third-party TTS service',
      supportedLanguages: ['zh-CN', 'en-US'],
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error with TTS service:', error)
    res.status(500).json({ 
      error: 'TTS service error',
      message: error.message 
    })
  }
})

// 语音指令处理
router.post('/process-command', async (req, res) => {
  try {
    const { text, context } = req.body
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' })
    }

    // 简单的语音指令识别
    const commands = {
      '创建行程': 'create_plan',
      '开始规划': 'start_planning', 
      '预算估算': 'estimate_budget',
      '保存行程': 'save_trip',
      '查看行程': 'view_trips',
      '删除行程': 'delete_trip',
      '帮助': 'help'
    }

    let detectedCommand = null
    let commandType = null

    // 检查是否包含已知指令
    for (const [key, value] of Object.entries(commands)) {
      if (text.includes(key)) {
        detectedCommand = key
        commandType = value
        break
      }
    }

    res.json({
      success: true,
      text: text,
      command: detectedCommand,
      commandType: commandType,
      hasCommand: !!detectedCommand,
      suggestions: detectedCommand ? 
        `检测到指令: ${detectedCommand}` : 
        '未识别到特定指令，请尝试说"创建行程"、"预算估算"等',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error processing voice command:', error)
    res.status(500).json({ 
      error: 'Failed to process voice command',
      message: error.message 
    })
  }
})

module.exports = router