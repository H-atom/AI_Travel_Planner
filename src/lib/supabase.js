import { createClient } from '@supabase/supabase-js'

let supabase = null

export const getSupabaseClient = () => {
  if (!supabase) {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    
    // 只有在配置有效时才创建客户端
    if (supabaseUrl && supabaseUrl.startsWith('https') && supabaseKey) {
      supabase = createClient(supabaseUrl, supabaseKey)
    }
  }
  return supabase
}

export const isSupabaseConfigured = () => {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  return !!(supabaseUrl && supabaseUrl.startsWith('https') && supabaseKey)
}