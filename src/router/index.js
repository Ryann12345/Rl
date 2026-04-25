import { createRouter, createWebHistory } from 'vue-router'
import Layout from '@/layout/index.vue'

const routes = [
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '首页', icon: 'HomeFilled' }
      },
      {
        path: 'meeting-rooms',
        name: 'MeetingRooms',
        component: () => import('@/views/meeting-rooms/index.vue'),
        meta: { title: '会议室管理', icon: 'OfficeBuilding' }
      },
      {
        path: 'reservation',
        name: 'Reservation',
        component: () => import('@/views/reservation/index.vue'),
        meta: { title: '预约会议室', icon: 'Calendar' }
      },
      {
        path: 'face-record',
        name: 'FaceRecord',
        component: () => import('@/views/face-record/index.vue'),
        meta: { title: '人脸录入', icon: 'User' }
      },
      {
        path: 'face-checkin',
        name: 'FaceCheckin',
        component: () => import('@/views/face-checkin/index.vue'),
        meta: { title: '人脸签到', icon: 'Promotion' }
      },
      {
        path: 'records',
        name: 'Records',
        component: () => import('@/views/records/index.vue'),
        meta: { title: '预约记录', icon: 'Document' }
      },
      {
        path: 'audit',
        name: 'Audit',
        component: () => import('@/views/audit/index.vue'),
        meta: { title: '后台审核', icon: 'Check' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router