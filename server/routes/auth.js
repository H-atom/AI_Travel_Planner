const express = require('express')
const { createClient } = require('@supabase/supabase-js')

const router = express.Router()

// 使用服务密钥创建 Supabase 管理客户端
const supabaseUrl = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_KEY



// 注册并自动确认邮箱
router.post('/register', async (req, res) => {
  try {
    console.log('开始处理注册请求...')
    
    const { email, password, name } = req.body
    console.log('接收到注册数据:', { 
      email: email ? '***' : '未提供', 
      password: password ? '***' : '未提供',
      name: name ? '***' : '未提供'
    })

    if (!email || !password || !name) {
      console.log('缺少必要参数')
      return res.status(400).json({ error: '缺少邮箱、密码或姓名' })
    }

    if (!supabaseUrl || !serviceKey) {
      console.log('环境变量缺失:', { supabaseUrl: !!supabaseUrl, serviceKey: !!serviceKey })
      return res.status(500).json({ error: '服务密钥未配置，无法执行管理注册' })
    }

    console.log('创建 Supabase 管理客户端...')
    const adminClient = createClient(supabaseUrl, serviceKey)

    console.log('调用 Supabase 创建用户...')
    const { data, error } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true
    })

    if (error) {
      console.log('Supabase 创建用户失败:', error)
      // 新增：服务密钥不可用时回退到匿名注册（需要邮箱确认）
      if ((error.status === 401) || (error.message && error.message.includes('Invalid API key'))) {
        console.log('检测到服务密钥不可用，回退到匿名注册（需要邮箱确认）...')
        const anonKey = process.env.SUPABASE_ANON_KEY
        if (!anonKey) {
          return res.status(500).json({ error: '服务密钥无效且匿名密钥未配置，无法注册' })
        }
        const fallbackClient = createClient(supabaseUrl, anonKey)
        const { data: signUpData, error: signUpError } = await fallbackClient.auth.signUp({ email, password })
        if (signUpError) {
          return res.status(signUpError.status || 500).json({ error: signUpError.message })
        }
        return res.json({
          success: true,
          user: signUpData.user,
          session: signUpData.session,
          needsConfirmation: true,
          message: '已使用匿名注册，请在邮箱中确认后登录'
        })
      }
      return res.status(error.status || 500).json({ error: error.message })
    }

    console.log('用户创建成功:', data.user?.id)

    // 将基础资料写入业务表 User（使用服务角色绕过RLS）
    console.log('写入 User 表资料...')
    const userRow = { 
      id: data.user.id, 
      email, 
      name,
      password: password, // 注意：实际生产环境中不应存储明文密码，这里仅为满足表结构
      create_at: new Date().toISOString()
    }
    const { data: profileData, error: profileError } = await adminClient
      .from('User')
      .upsert(userRow, { onConflict: 'id' })
      .select()
      .single()

    if (profileError) {
      console.log('写入 User 表失败:', profileError)
      return res.status(500).json({ error: `插入用户资料失败: ${profileError.message}` })
    }

    return res.json({ success: true, user: data.user, profile: profileData })
  } catch (err) {
    console.error('Auth register error:', err)
    return res.status(500).json({ error: '服务器内部错误' })
  }
})

// 登录：使用匿名密钥执行密码登录并返回会话
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: '缺少邮箱或密码' })
    }

    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY
    if (!supabaseUrl || !supabaseAnonKey) {
      return res.status(500).json({ error: 'Supabase未正确配置' })
    }

    const client = createClient(supabaseUrl, supabaseAnonKey)
    const { data, error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
      return res.status(error.status || 400).json({ error: error.message })
    }

    // 同步返回业务资料（服务角色绕过RLS）
    const adminClient = createClient(supabaseUrl, serviceKey)
    const { data: profile, error: profileError } = await adminClient
      .from('User')
      .select('*')
      .eq('id', data.user.id)
      .single()

    return res.json({
      success: true,
      user: data.user,
      session: data.session,
      profile: profileError ? null : profile
    })
  } catch (err) {
    console.error('Auth login error:', err)
    return res.status(500).json({ error: '服务器内部错误' })
  }
})

module.exports = router