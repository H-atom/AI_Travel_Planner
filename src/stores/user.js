import { defineStore } from 'pinia'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { authConfig, getAuthErrorMessage } from '@/config/auth'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,
    isLoggedIn: false,
    // 新增：业务用户资料（来自User表）
    profile: null
  }),

  actions: {
    async login(email, password) {
      try {
        // 统一走后端登录，返回Supabase会话
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        })
        const result = await response.json().catch(() => ({ success: false, error: `HTTP ${response.status}` }))
        if (!response.ok || !result.success) {
          return { success: false, error: result.error || `HTTP ${response.status}` }
        }

        const supabase = getSupabaseClient()
        if (!supabase) {
          return { success: false, error: 'Supabase未配置' }
        }
        // 设置前端Supabase会话，保证RLS读取可用
        await supabase.auth.setSession({
          access_token: result.session?.access_token,
          refresh_token: result.session?.refresh_token
        })

        // 获取当前用户
        const { data: userInfo } = await supabase.auth.getUser()
        this.user = userInfo?.user || result.user
        this.isLoggedIn = true

        // 登录后读取业务表User中的资料（优先用后端返回）
        if (result.profile) {
          this.profile = result.profile
        } else {
          try {
            const { data: profile, error: profileError } = await supabase
              .from('User')
              .select('*')
              .eq('id', this.user.id)
              .single()
            this.profile = profileError ? null : profile
          } catch (e) {
            console.warn('读取User表资料异常:', e?.message || e)
            this.profile = null
          }
        }

        return { success: true }
      } catch (error) {
        return { 
          success: false, 
          error: getAuthErrorMessage(error),
          originalError: error.message 
        }
      }
    },

    async register(email, password, name) {
      try {
        // 后端admin注册，自动确认邮箱，并写入User表
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name })
        })
        const result = await response.json().catch(() => ({ success: false, error: `HTTP ${response.status}` }))
        if (!response.ok || !result.success) {
          return { success: false, error: result.error || `HTTP ${response.status}` }
        }

        // 如果后端返回需要邮箱确认，则不尝试登录，直接提示
        if (result.needsConfirmation) {
          return { success: true, needsConfirmation: true, message: result.message || '注册成功，请前往邮箱确认后登录' }
        }

        // 否则注册成功后，调用统一的后端登录接口，并设置前端Supabase会话
        const loginResult = await this.login(email, password)
        return loginResult.success ? { success: true } : loginResult
      } catch (error) {
        return { 
          success: false, 
          error: getAuthErrorMessage(error),
          originalError: error.message 
        }
      }
    },

    async logout() {
      try {
        const supabase = getSupabaseClient()
        if (!supabase) {
          console.warn('Supabase未配置，无法执行登出')
          this.user = null
          this.isLoggedIn = false
          this.profile = null
          return
        }
        
        const { error } = await supabase.auth.signOut()
        if (error) throw error
        
        this.user = null
        this.isLoggedIn = false
        this.profile = null
      } catch (error) {
        console.error('Logout error:', error)
      }
    },

    async checkAuth() {
      try {
        const supabase = getSupabaseClient()
        if (!supabase) {
          console.warn('Supabase未配置，跳过认证检查')
          return
        }
        
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          this.user = session.user
          this.isLoggedIn = true

          // 恢复会话时同步User表资料
          try {
            const { data: profile, error: profileError } = await supabase
              .from('User')
              .select('*')
              .eq('id', session.user.id)
              .single()
            if (!profileError) {
              this.profile = profile
            } else {
              console.warn('读取User表资料失败:', profileError.message)
              this.profile = null
            }
          } catch (e) {
            console.warn('读取User表资料异常:', e?.message || e)
            this.profile = null
          }
        } else {
          this.user = null
          this.isLoggedIn = false
          this.profile = null
        }
      } catch (error) {
        console.error('Auth check error:', error)
      }
    }
  }
})