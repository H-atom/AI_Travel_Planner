const axios = require('axios')

// 测试AI配置和提示词模板
async function testAIConfiguration() {
  console.log('🧪 测试AI配置和提示词模板...\n')
  
  const baseURL = 'http://localhost:3002/api/ai'
  
  try {
    // 1. 测试健康检查
    console.log('1️⃣ 测试AI健康检查...')
    try {
      const healthResponse = await axios.get(`${baseURL}/key-health`)
      console.log('✅ 健康检查成功:', healthResponse.data)
    } catch (healthError) {
      console.log('❌ 健康检查失败:', healthError.response?.data || healthError.message)
      
      if (healthError.response?.data?.message?.includes('AI服务配置错误')) {
        console.log('💡 提示: 请在 .env 文件中配置正确的 QWEN_API_KEY')
        console.log('   获取API密钥: https://dashscope.console.aliyun.com/')
      }
    }
    
    console.log('\n2️⃣ 测试旅行计划生成...')
    
    // 2. 测试生成计划（即使API密钥无效，也能验证提示词模板结构）
    const testInput = {
      userInput: '我想去北京3天，预算3000元，喜欢历史文化',
      destination: '北京',
      duration: 3,
      budget: 3000,
      preferences: { interests: ['历史', '文化', '美食'] }
    }
    
    try {
      const planResponse = await axios.post(`${baseURL}/generate-plan`, testInput)
      console.log('✅ 生成计划成功!')
      console.log('📋 计划数据结构:', JSON.stringify(planResponse.data, null, 2))
    } catch (planError) {
      console.log('❌ 生成计划失败:', planError.response?.data || planError.message)
      
      const errorData = planError.response?.data
      if (errorData?.type === 'config_error') {
        console.log('\n🔧 配置问题解决方案:')
        console.log('1. 获取通义千问API密钥: https://dashscope.console.aliyun.com/')
        console.log('2. 在 server/.env 文件中设置: QWEN_API_KEY=your_actual_api_key')
        console.log('3. 重启服务器: npm run dev')
      } else if (errorData?.type === 'network_error') {
        console.log('\n🌐 网络问题解决方案:')
        console.log('1. 检查网络连接')
        console.log('2. 如需代理，在 .env 中设置: HTTPS_PROXY=http://proxy:port')
      }
    }
    
    console.log('\n3️⃣ 验证提示词模板结构...')
    
    // 3. 验证提示词模板（通过检查路由文件）
    const fs = require('fs')
    const aiRouteContent = fs.readFileSync('./routes/ai.js', 'utf8')
    
    const hasSystemPrompt = aiRouteContent.includes('TRAVEL_PROMPT_TEMPLATE')
    const hasJSONFormat = aiRouteContent.includes('"overview"')
    const hasBudgetStructure = aiRouteContent.includes('"budget"')
    const hasDaysStructure = aiRouteContent.includes('"days"')
    
    console.log('✅ 提示词模板检查:')
    console.log(`   - 系统提示词: ${hasSystemPrompt ? '✅' : '❌'}`)
    console.log(`   - JSON格式要求: ${hasJSONFormat ? '✅' : '❌'}`)
    console.log(`   - 预算结构: ${hasBudgetStructure ? '✅' : '❌'}`)
    console.log(`   - 行程天数结构: ${hasDaysStructure ? '✅' : '❌'}`)
    
    console.log('\n4️⃣ AI服务配置检查...')
    
    const hasQwenConfig = aiRouteContent.includes('qwen:')
    const hasOpenAIBackup = aiRouteContent.includes('openai:')
    const hasProviderSwitch = aiRouteContent.includes('AI_PROVIDER')
    
    console.log('✅ AI服务配置检查:')
    console.log(`   - 通义千问配置: ${hasQwenConfig ? '✅' : '❌'}`)
    console.log(`   - OpenAI备用配置: ${hasOpenAIBackup ? '✅' : '❌'}`)
    console.log(`   - 服务提供商切换: ${hasProviderSwitch ? '✅' : '❌'}`)
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error.message)
  }
}

// 运行测试
testAIConfiguration().then(() => {
  console.log('\n🎉 AI配置测试完成!')
  console.log('\n📝 下一步操作:')
  console.log('1. 配置真实的QWEN_API_KEY')
  console.log('2. 启动前端: npm run dev (在项目根目录)')
  console.log('3. 访问 http://localhost:5173/planner 测试完整功能')
}).catch(console.error)