import { defineStore } from 'pinia'
import { getSupabaseClient } from '@/lib/supabase'

export const useTravelStore = defineStore('travel', {
  state: () => ({
    currentTrip: null,
    trips: [],
    isLoading: false
  }),

  actions: {
    async createTrip(tripData) {
      try {
        this.isLoading = true
        const supabase = getSupabaseClient()
        if (!supabase) {
          return { success: false, error: 'Supabase未配置' }
        }
        
        const { data: { user } } = await supabase.auth.getUser()
        
        const { data, error } = await supabase
          .from('trips')
          .insert([
            {
              ...tripData,
              user_id: user.id,
              created_at: new Date().toISOString()
            }
          ])
          .select()
          .single()
        
        if (error) throw error
        
        this.currentTrip = data
        this.trips.unshift(data)
        return { success: true, trip: data }
      } catch (error) {
        return { success: false, error: error.message }
      } finally {
        this.isLoading = false
      }
    },

    async getUserTrips() {
      try {
        this.isLoading = true
        const supabase = getSupabaseClient()
        if (!supabase) {
          console.warn('Supabase未配置，返回空行程列表')
          return []
        }
        
        const { data: { user } } = await supabase.auth.getUser()
        
        const { data, error } = await supabase
          .from('trips')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
        
        if (error) throw error
        
        this.trips = data
        return data
      } catch (error) {
        console.error('Error fetching trips:', error)
        return []
      } finally {
        this.isLoading = false
      }
    },

    async updateTrip(tripId, updates) {
      try {
        const supabase = getSupabaseClient()
        if (!supabase) {
          return { success: false, error: 'Supabase未配置' }
        }
        
        const { data, error } = await supabase
          .from('trips')
          .update(updates)
          .eq('id', tripId)
          .select()
          .single()
        
        if (error) throw error
        
        // 更新本地状态
        const index = this.trips.findIndex(trip => trip.id === tripId)
        if (index !== -1) {
          this.trips[index] = data
        }
        
        if (this.currentTrip?.id === tripId) {
          this.currentTrip = data
        }
        
        return { success: true, trip: data }
      } catch (error) {
        return { success: false, error: error.message }
      }
    },

    async deleteTrip(tripId) {
      try {
        const supabase = getSupabaseClient()
        if (!supabase) {
          return { success: false, error: 'Supabase未配置' }
        }
        
        const { error } = await supabase
          .from('trips')
          .delete()
          .eq('id', tripId)
        
        if (error) throw error
        
        // 从本地状态中移除
        this.trips = this.trips.filter(trip => trip.id !== tripId)
        if (this.currentTrip?.id === tripId) {
          this.currentTrip = null
        }
        
        return { success: true }
      } catch (error) {
        return { success: false, error: error.message }
      }
    }
  }
})