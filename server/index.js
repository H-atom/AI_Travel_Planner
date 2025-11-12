const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const path = require('path')

// 加载环境变量（固定到server/.env）
dotenv.config({ path: path.resolve(__dirname, '.env') })

const app = express()
const PORT = process.env.PORT || 3001

// 中间件
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// 路由导入
const travelRoutes = require('./routes/travel')
const aiRoutes = require('./routes/ai')
const voiceRoutes = require('./routes/voice')
const authRoutes = require('./routes/auth')

// 使用路由
app.use('/api/travel', travelRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/voice', voiceRoutes)
app.use('/api/auth', authRoutes)

// 健康检查端点
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'AI Travel Planner Server is running',
    timestamp: new Date().toISOString()
  })
})

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('Error:', err.stack)
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong!'
  })
})

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' })
})

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`)
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`)
})

module.exports = app