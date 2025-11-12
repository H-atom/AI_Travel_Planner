// Supabase 诊断脚本
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// 手动读取 .env 文件
function loadEnv() {
  const envPath = path.join(__dirname, '.env')
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env 文件不存在')
    return {}
  }
  
  const envContent = fs.readFileSync(envPath, 'utf8')
  const env = {}
  
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=')
    if (key && valueParts.length > 0) {
      env[key.trim()] = valueParts.join('=').trim()
    }
  })
  
  return env
}

const env = loadEnv()
const supabaseUrl = env.VITE_SUPABASE_URL
const supabaseKey = env.VITE_SUPABASE_ANON_KEY

console.log('🔍 Supabase 诊断开始...\n')

// 检查环境变量
console.log('📋 环境变量检查:')
console.log(`URL: ${supabaseUrl ? '✅ 已设置' : '❌ 未设置'}`)
console.log(`Key: ${supabaseKey ? '✅ 已设置' : '❌ 未设置'}`)
console.log(`Key长度: ${supabaseKey ? supabaseKey.length : 0}`)
console.log('')

if (!supabaseUrl || !supabaseKey) {
  console.log('❌ 环境变量未正确配置，请检查 .env 文件')
  process.exit(1)
}

// 创建客户端
const supabase = createClient(supabaseUrl, supabaseKey)

async function diagnose() {
  try {
    // 1. 测试基本连接
    console.log('🔗 测试基本连接...')
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) {
      console.log(`❌ 会话获取失败: ${sessionError.message}`)
    } else {
      console.log('✅ 基本连接正常')
    }
    console.log('')

    // 2. 测试注册功能
    console.log('📝 测试注册功能...')
    const testEmail = `test${Date.now()}@gmail.com`
    const testPassword = 'test123456'
    
    console.log(`尝试注册用户: ${testEmail}`)
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword
    })
    
    if (signUpError) {
      console.log(`❌ 注册失败: ${signUpError.message}`)
      console.log(`错误详情:`, signUpError)
    } else {
      console.log('✅ 注册请求成功')
      console.log(`用户ID: ${signUpData.user?.id}`)
      console.log(`邮箱: ${signUpData.user?.email}`)
      console.log(`邮箱确认状态: ${signUpData.user?.email_confirmed_at ? '已确认' : '未确认'}`)
      console.log(`会话状态: ${signUpData.session ? '已创建' : '未创建'}`)
      
      if (!signUpData.session) {
        console.log('ℹ️  需要邮箱确认才能登录')
      }
    }
    console.log('')

    // 3. 测试登录功能
    console.log('🔐 测试登录功能...')
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword
    })
    
    if (signInError) {
      console.log(`❌ 登录失败: ${signInError.message}`)
      if (signInError.message.includes('Invalid login credentials')) {
        console.log('ℹ️  这通常意味着需要邮箱确认或用户不存在')
      }
    } else {
      console.log('✅ 登录成功')
      console.log(`用户ID: ${signInData.user?.id}`)
    }
    console.log('')

    // 4. 检查用户表
    console.log('👥 检查用户表...')
    try {
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('*')
        .limit(1)
      
      if (usersError) {
        console.log(`❌ 用户表查询失败: ${usersError.message}`)
        if (usersError.message.includes('relation "public.users" does not exist')) {
          console.log('ℹ️  用户表不存在，这是正常的，Supabase使用内置的auth.users表')
        }
      } else {
        console.log('✅ 用户表查询成功')
        console.log(`用户数量: ${users?.length || 0}`)
      }
    } catch (err) {
      console.log(`❌ 用户表检查异常: ${err.message}`)
    }
    console.log('')

    // 5. 检查认证用户
    console.log('🔍 检查认证用户...')
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError && userError.message !== 'Invalid JWT') {
        console.log(`❌ 获取用户失败: ${userError.message}`)
      } else {
        console.log('✅ 认证API正常')
      }
    } catch (err) {
      console.log(`❌ 认证检查异常: ${err.message}`)
    }

  } catch (error) {
    console.log(`❌ 诊断过程中发生异常: ${error.message}`)
    console.log(error)
  }
}

// 运行诊断
diagnose().then(() => {
  console.log('\n🏁 诊断完成')
  process.exit(0)
}).catch(error => {
  console.log(`\n💥 诊断失败: ${error.message}`)
  process.exit(1)
})