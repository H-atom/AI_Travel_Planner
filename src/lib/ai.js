import axios from 'axios'

class AIService {
  constructor() {
    // 后端API基础URL（支持通过环境变量覆盖）
    this.baseURL = import.meta.env.VITE_API_BASE_URL || '/api/ai'
  }

  /**
   * 生成旅行计划
   * @param {string} userInput - 用户输入的旅行需求
   * @param {Object} options - 可选参数
   * @returns {Promise<Object>} 旅行计划数据
   */
  async generateTravelPlan(userInput, options = {}) {
    try {
      const { destination, duration, budget, preferences } = options
      
      console.log('AI服务调用参数:', {
        userInput: userInput.substring(0, 50) + (userInput.length > 50 ? '...' : ''),
        destination,
        duration,
        budget,
        preferences
      })

      // 使用模拟数据进行本地开发测试
      if (window.location.hostname === 'localhost' && import.meta.env.VITE_FORCE_REAL_API !== 'true') {
        console.log('使用模拟数据进行本地开发测试');
        return this._getMockTravelPlan(destination || '南京', duration || 3);
      }

      const timeoutMs = Number(import.meta.env.VITE_AI_REQUEST_TIMEOUT_MS) || 90000
      const response = await axios.post(`${this.baseURL}/generate-plan`, {
        userInput,
        destination,
        duration,
        budget,
        preferences
      }, {
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json'
        }
      })

      console.log('AI后端响应:', response.data)
      if (response.data.success) {
        const data = response.data.data
        this._logPlanData(data)
        return data
      } else {
        console.error('服务器返回错误:', response.data);
        throw new Error(response.data.error || '生成旅行计划失败')
      }

    } catch (error) {
      console.error('AI服务错误:', error)
      
      // 处理不同类型的错误
      if (error.response?.data) {
        const errorData = error.response.data
        console.log('服务器错误详情:', errorData);
        
        if (errorData.type === 'config_error') {
          throw new Error('AI服务配置错误，请联系管理员')
        } else if (errorData.type === 'network_error') {
          throw new Error('网络连接错误，请检查网络设置')
        } else if (errorData.type === 'auth_error') {
          throw new Error('AI服务认证失败')
        } else if (errorData.type === 'rate_limit_error') {
          throw new Error('请求过于频繁，请稍后再试')
        } else {
          throw new Error(errorData.error || '生成旅行计划失败')
        }
      }
      
      // 如果是本地开发环境，返回模拟数据
      if (window.location.hostname === 'localhost' && import.meta.env.VITE_FORCE_REAL_API !== 'true') {
        console.log('服务器错误，使用模拟数据');
        const destination = options.destination || '南京';
        const duration = options.duration || 3;
        return this._getMockTravelPlan(destination, duration);
      }
      
      if (error.code === 'ECONNABORTED' || (typeof error.message === 'string' && error.message.includes('timeout'))) {
        throw new Error('请求超时，请稍后重试或减少行程复杂度')
      }
      throw new Error(error.message || '生成旅行计划失败')
    }
  }

  // 调试：输出计划数据的详细格式
  _logPlanData(plan) {
    try {
      console.group('AI 返回数据的详细格式')
      console.log('结构说明:', {
        overview: 'string',
        days: '[{ day, title, date, morning{time,activity,location,cost,tips}, afternoon{...}, evening{...}, accommodation{ name,type,location,price,features }, transport, dailyBudget }]',
        budget: '{ transportation{ flight, local, total }, accommodation{ perNight, totalNights, total }, meals{ perDay, total }, activities{ tickets, entertainment, total }, shopping, emergency, totalBudget }',
        tips: 'string[]',
        bestTime: 'string',
        weather: 'string',
        culture: 'string',
        emergency: '{ contacts, hospitals, embassy }',
        packing: 'string[]',
        rawResponse: 'string'
      })
      console.log('实际返回数据示例:')
      console.dir(plan, { depth: null })
      // 概要速览
      console.table({
        overview: !!plan?.overview,
        daysCount: Array.isArray(plan?.days) ? plan.days.length : 0,
        hasBudget: !!plan?.budget,
        tipsCount: Array.isArray(plan?.tips) ? plan.tips.length : 0,
        hasExtras: !!(plan?.bestTime || plan?.weather || plan?.culture)
      })
      // 第一日详情（如有）
      if (Array.isArray(plan?.days) && plan.days.length) {
        console.log('第1天详情:')
        console.dir(plan.days[0], { depth: null })
      }
      console.groupEnd()
    } catch (e) {
      console.warn('打印返回格式失败:', e?.message || e)
    }
  }
  
  // 生成模拟旅行计划数据（用于本地开发测试）
  _getMockTravelPlan(destination = '南京', duration = 3) {
    console.log(`生成${destination}的${duration}天模拟行程`);
    
    // 根据目的地生成不同的景点
    const attractions = {
      '南京': ['夫子庙', '中山陵', '总统府', '玄武湖', '明孝陵', '鸡鸣寺', '南京博物院'],
      '北京': ['故宫', '天安门', '颐和园', '长城', '天坛', '恭王府', '圆明园'],
      '上海': ['外滩', '豫园', '南京路', '东方明珠', '迪士尼', '田子坊', '静安寺'],
      '杭州': ['西湖', '灵隐寺', '雷峰塔', '宋城', '西溪湿地', '龙井村', '千岛湖'],
      '广州': ['沙面', '白云山', '陈家祠', '长隆', '北京路', '珠江夜游', '越秀公园'],
      '成都': ['宽窄巷子', '锦里', '武侯祠', '杜甫草堂', '青城山', '都江堰', '大熊猫基地'],
      '重庆': ['洪崖洞', '解放碑', '磁器口', '长江索道', '李子坝', '南山一棵树', '武隆天坑'],
      '西安': ['兵马俑', '城墙', '大雁塔', '回民街', '华清池', '钟楼', '陕西历史博物馆'],
      '深圳': ['世界之窗', '欢乐谷', '东部华侨城', '大梅沙', '深圳湾', '莲花山', '深圳博物馆'],
      '三亚': ['亚龙湾', '天涯海角', '蜈支洲岛', '南山寺', '大东海', '西岛', '鹿回头'],
      '大理': ['大理古城', '洱海', '崇圣寺三塔', '喜洲古镇', '双廊', '苍山', '海舌公园'],
      '丽江': ['丽江古城', '玉龙雪山', '束河古镇', '木府', '黑龙潭', '蓝月谷', '白沙古镇'],
      '昆明': ['石林', '滇池', '翠湖', '云南民族村', '西山龙门', '斗南花市', '南屏街']
    };
    
    // 如果没有预设的景点，使用通用景点
    const cityAttractions = attractions[destination] || 
      [`${destination}景点1`, `${destination}景点2`, `${destination}景点3`, 
       `${destination}景点4`, `${destination}景点5`, `${destination}景点6`];
    
    // 生成每天的行程
    const days = [];
    for (let i = 1; i <= duration; i++) {
      // 确保不超出景点数组范围
      const morningIndex = ((i - 1) * 3) % cityAttractions.length;
      const afternoonIndex = (((i - 1) * 3) + 1) % cityAttractions.length;
      const eveningIndex = (((i - 1) * 3) + 2) % cityAttractions.length;
      
      days.push({
        title: `第${i}天`,
        morning: {
          time: '09:00-12:00',
          activity: `参观${cityAttractions[morningIndex]}`,
          location: `${cityAttractions[morningIndex]}`,
          cost: '约100元',
          tips: '建议提前购票'
        },
        afternoon: {
          time: '14:00-17:00',
          activity: `游览${cityAttractions[afternoonIndex]}`,
          location: `${cityAttractions[afternoonIndex]}`,
          cost: '约80元',
          tips: '下午人少，游览体验更佳'
        },
        evening: {
          time: '18:00-21:00',
          activity: `体验${cityAttractions[eveningIndex]}夜景`,
          location: `${cityAttractions[eveningIndex]}`,
          cost: '约120元',
          tips: '晚上可以欣赏灯光秀'
        },
        accommodation: {
          name: `${destination}舒适酒店`,
          location: `${destination}市中心`,
          price: '约300元/晚',
          features: '免费早餐，WiFi覆盖'
        }
      });
    }
    
    return {
      destination: destination,
      duration: duration,
      overview: `这是一份${duration}天的${destination}旅行计划，包含了主要景点和美食推荐。行程安排紧凑而不匆忙，让您能够充分体验${destination}的魅力。`,
      budget: {
        transportation: {
          flight: `约${Math.round(duration * 300)}元`,
          local: `约${Math.round(duration * 50)}元`,
          total: `约${Math.round(duration * 350)}元`
        },
        accommodation: {
          perNight: '约300元',
          totalNights: `${duration}晚`,
          total: `约${duration * 300}元`
        },
        meals: {
          perDay: '约150元',
          total: `约${duration * 150}元`
        },
        activities: {
          tickets: `约${Math.round(duration * 100)}元`,
          entertainment: `约${Math.round(duration * 80)}元`,
          total: `约${Math.round(duration * 180)}元`
        },
        shopping: `约${Math.round(duration * 200)}元`,
        emergency: `约${Math.round(duration * 100)}元`,
        totalBudget: `约${Math.round(duration * 1180)}元`
      },
      days: days,
      bestTime: `${destination}最佳旅游季节为春秋两季，气候宜人。`,
      weather: `${destination}四季分明，夏季炎热，冬季寒冷，建议提前查看天气预报。`,
      culture: `${destination}有着悠久的历史文化，游览时请尊重当地习俗。`,
      emergency: {
        contacts: '紧急联系电话：110（警察）、120（急救）、119（消防）',
        hospitals: `${destination}中心医院、${destination}人民医院`,
        embassy: '中国公民境内旅行无需使领馆信息'
      },
      packing: [
        '舒适的鞋子和衣物',
        '相机和充电器',
        '常用药品',
        '身份证和其他证件',
        '现金和银行卡',
        '防晒用品'
      ],
      tips: [
        '提前预订酒店可以获得更优惠的价格',
        '建议下载当地地图应用，方便导航',
        '准备一些常用药物，以防不时之需',
        `${destination}的公共交通非常便利，可以考虑购买交通卡`,
        '尊重当地文化和习俗，注意着装得体',
        '保管好个人财物，特别是在人多的景点'
      ]
    };
  }

  /**
   * 估算旅行预算
   * @param {string} destination - 目的地
   * @param {number} duration - 天数
   * @param {Object} preferences - 偏好设置
   * @returns {Promise<Object>} 预算估算数据
   */
  async estimateBudget(destination, duration, preferences = {}) {
    try {
      const response = await axios.post(`${this.baseURL}/estimate-budget`, {
        destination,
        duration,
        preferences
      })

      if (response.data.success) {
        return response.data.data
      } else {
        throw new Error(response.data.error || '预算估算失败')
      }

    } catch (error) {
      console.error('预算估算错误:', error)
      
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error)
      }
      
      throw new Error(error.message || '预算估算失败')
    }
  }

  /**
   * 获取旅行建议
   * @param {string} destination - 目的地
   * @param {Object} preferences - 偏好设置
   * @returns {Promise<Object>} 旅行建议数据
   */
  async getTravelAdvice(destination, preferences = {}) {
    try {
      const response = await axios.post(`${this.baseURL}/travel-advice`, {
        destination,
        preferences
      })

      if (response.data.success) {
        return response.data.data
      } else {
        throw new Error(response.data.error || '获取旅行建议失败')
      }

    } catch (error) {
      console.error('获取旅行建议错误:', error)
      
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error)
      }
      
      throw new Error(error.message || '获取旅行建议失败')
    }
  }

  /**
   * 检查AI服务健康状态
   * @returns {Promise<Object>} 健康检查结果
   */
  async checkHealth() {
    try {
      const response = await axios.get(`${this.baseURL}/key-health`)
      return response.data
    } catch (error) {
      console.error('AI健康检查错误:', error)
      throw new Error('AI服务不可用')
    }
  }

  /**
   * 获取AI服务状态信息
   * @returns {Promise<Object>} 服务状态信息
   */
  async getServiceInfo() {
    try {
      const healthData = await this.checkHealth()
      return {
        available: healthData.ok,
        provider: healthData.provider,
        model: healthData.model,
        message: healthData.message
      }
    } catch (error) {
      return {
        available: false,
        provider: 'unknown',
        model: 'unknown',
        message: error.message
      }
    }
  }
}

// 导出单例实例
export const aiService = new AIService()

// 默认导出类
export default AIService