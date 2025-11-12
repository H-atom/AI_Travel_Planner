const express = require('express')
const { createClient } = require('@supabase/supabase-js')

const router = express.Router()

// 初始化 Supabase 客户端
const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseKey)

// 获取用户行程列表
router.get('/trips', async (req, res) => {
  try {
    const { userId } = req.query
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' })
    }

    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

    res.json({ trips: data })
  } catch (error) {
    console.error('Error fetching trips:', error)
    res.status(500).json({ error: 'Failed to fetch trips' })
  }
})

// 创建新行程
router.post('/trips', async (req, res) => {
  try {
    const { userId, tripData } = req.body
    
    if (!userId || !tripData) {
      return res.status(400).json({ error: 'User ID and trip data are required' })
    }

    const { data, error } = await supabase
      .from('trips')
      .insert([
        {
          user_id: userId,
          ...tripData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ])
      .select()
      .single()

    if (error) {
      throw error
    }

    res.status(201).json({ trip: data })
  } catch (error) {
    console.error('Error creating trip:', error)
    res.status(500).json({ error: 'Failed to create trip' })
  }
})

// 更新行程
router.put('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { updates } = req.body
    
    if (!updates) {
      return res.status(400).json({ error: 'Updates are required' })
    }

    const { data, error } = await supabase
      .from('trips')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      throw error
    }

    res.json({ trip: data })
  } catch (error) {
    console.error('Error updating trip:', error)
    res.status(500).json({ error: 'Failed to update trip' })
  }
})

// 删除行程
router.delete('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params

    const { error } = await supabase
      .from('trips')
      .delete()
      .eq('id', id)

    if (error) {
      throw error
    }

    res.json({ message: 'Trip deleted successfully' })
  } catch (error) {
    console.error('Error deleting trip:', error)
    res.status(500).json({ error: 'Failed to delete trip' })
  }
})

// 获取行程详情
router.get('/trips/:id', async (req, res) => {
  try {
    const { id } = req.params

    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      throw error
    }

    if (!data) {
      return res.status(404).json({ error: 'Trip not found' })
    }

    res.json({ trip: data })
  } catch (error) {
    console.error('Error fetching trip:', error)
    res.status(500).json({ error: 'Failed to fetch trip' })
  }
})

module.exports = router