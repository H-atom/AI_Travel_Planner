// 认证配置
export const authConfig = {
  // 是否需要邮箱确认
  requireEmailConfirmation: true,
  
  // 开发模式设置
  development: {
    // 在开发环境中，我们可以提供一些便利功能
    showEmailConfirmationHelp: true,
    allowTestAccounts: true
  },
  
  // 邮箱确认相关消息
  messages: {
    registrationSuccess: '注册成功！',
    emailConfirmationRequired: '请检查您的邮箱并点击确认链接完成注册',
    emailNotConfirmed: '邮箱未确认，请先确认邮箱后再登录',
    loginSuccess: '登录成功！',
    registrationFailed: '注册失败',
    loginFailed: '登录失败'
  }
}

// 检查是否为开发环境
export const isDevelopment = import.meta.env.DEV

// 获取认证错误的友好消息
export const getAuthErrorMessage = (error) => {
  if (!error) return ''
  
  const errorMessage = error.message || error
  
  // 常见错误消息映射
  const errorMap = {
    'Email not confirmed': '邮箱未确认，请先确认邮箱后再登录',
    'Invalid login credentials': '邮箱或密码错误',
    'Email address ".*" is invalid': '邮箱地址格式无效',
    'Password should be at least 6 characters': '密码至少需要6个字符',
    'User already registered': '该邮箱已被注册',
    'Auth session missing': '未登录或会话已过期'
  }
  
  // 查找匹配的错误消息
  for (const [pattern, message] of Object.entries(errorMap)) {
    if (new RegExp(pattern).test(errorMessage)) {
      return message
    }
  }
  
  return errorMessage
}