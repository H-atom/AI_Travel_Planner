import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Planner from '../views/Planner.vue'
import Trips from '../views/Trips.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
  {
    path: '/planner',
    name: 'Planner',
    component: Planner
  },
  {
    path: '/trips',
    name: 'Trips',
    component: Trips
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router