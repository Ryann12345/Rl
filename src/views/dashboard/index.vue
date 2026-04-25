<template>
  <div class="dashboard-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon room-icon">
              <el-icon :size="30"><OfficeBuilding /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalRooms }}</div>
              <div class="stat-label">会议室总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon available-icon">
              <el-icon :size="30"><CircleCheck /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.availableRooms }}</div>
              <div class="stat-label">可用会议室</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon today-icon">
              <el-icon :size="30"><Calendar /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.todayMeetings }}</div>
              <div class="stat-label">今日会议</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon pending-icon">
              <el-icon :size="30"><Clock /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.pendingAudits }}</div>
              <div class="stat-label">待审核</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="16">
        <el-card class="timeline-card">
          <template #header>
            <div class="card-header">
              <span>今日会议时间轴</span>
              <el-tag type="info" size="small">{{ todayDate }}</el-tag>
            </div>
          </template>
          <el-timeline v-if="todayMeetings.length > 0">
            <el-timeline-item
              v-for="meeting in todayMeetings"
              :key="meeting.id"
              :type="getTimelineType(meeting)"
              :timestamp="`${meeting.startTime} - ${meeting.endTime}`"
              placement="top"
            >
              <el-card :shadow="getCardShadow(meeting)" class="meeting-card">
                <div class="meeting-header">
                  <span class="meeting-theme">{{ meeting.theme }}</span>
                  <el-tag :type="getStatusType(meeting.status)" size="small">
                    {{ getStatusText(meeting.status) }}
                  </el-tag>
                </div>
                <div class="meeting-info">
                  <div class="info-item">
                    <el-icon><OfficeBuilding /></el-icon>
                    <span>{{ meeting.meetingRoomName }}</span>
                  </div>
                  <div class="info-item">
                    <el-icon><User /></el-icon>
                    <span>主持人: {{ meeting.organizerName }}</span>
                  </div>
                  <div class="info-item" v-if="meeting.checkinStatus === 'checked'">
                    <el-tag type="success" size="small">已签到</el-tag>
                  </div>
                </div>
              </el-card>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-else description="今日暂无会议安排" />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="room-status-card">
          <template #header>
            <div class="card-header">
              <span>会议室状态</span>
            </div>
          </template>
          <div class="room-list">
            <div
              v-for="room in meetingRooms"
              :key="room.id"
              class="room-item"
              :class="isRoomAvailableToday(room.id) ? 'available' : 'occupied'"
            >
              <div class="room-info">
                <div class="room-name">{{ room.name }}</div>
                <div class="room-detail">
                  <span>{{ room.floor }} | 容纳{{ room.capacity }}人</span>
                </div>
              </div>
              <div class="room-status">
                <el-tag :type="isRoomAvailableToday(room.id) ? 'success' : 'danger'" size="small">
                  {{ isRoomAvailableToday(room.id) ? '空闲' : '占用' }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import { getMeetingRooms, getReservations, initDefaultData } from '@/utils/storage'

const meetingRooms = ref([])
const reservations = ref([])

const todayDate = computed(() => dayjs().format('YYYY年MM月DD日'))
const todayStr = computed(() => dayjs().format('YYYY-MM-DD'))

const stats = computed(() => {
  const todayMeetings = reservations.value.filter(r => r.date === todayStr.value && r.status === 'approved')
  const pendingAudits = reservations.value.filter(r => r.status === 'pending')
  
  return {
    totalRooms: meetingRooms.value.length,
    availableRooms: meetingRooms.value.filter(room => isRoomAvailableToday(room.id)).length,
    todayMeetings: todayMeetings.length,
    pendingAudits: pendingAudits.length
  }
})

const todayMeetings = computed(() => {
  return reservations.value
    .filter(r => r.date === todayStr.value && r.status === 'approved')
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
})

function isRoomAvailableToday(roomId) {
  const roomMeetings = reservations.value.filter(r => 
    r.meetingRoomId === roomId && 
    r.date === todayStr.value && 
    r.status === 'approved'
  )
  return roomMeetings.length === 0
}

function getTimelineType(meeting) {
  const now = dayjs().format('HH:mm')
  if (meeting.endTime < now) return 'success'
  if (meeting.startTime <= now && meeting.endTime >= now) return 'warning'
  return 'primary'
}

function getCardShadow(meeting) {
  const now = dayjs().format('HH:mm')
  if (meeting.startTime <= now && meeting.endTime >= now) return 'always'
  return 'never'
}

function getStatusType(status) {
  switch (status) {
    case 'approved': return 'success'
    case 'pending': return 'warning'
    case 'rejected': return 'danger'
    default: return 'info'
  }
}

function getStatusText(status) {
  switch (status) {
    case 'approved': return '已通过'
    case 'pending': return '待审核'
    case 'rejected': return '已拒绝'
    default: return status
  }
}

onMounted(() => {
  initDefaultData()
  meetingRooms.value = getMeetingRooms()
  reservations.value = getReservations()
})
</script>

<style scoped>
.dashboard-container {
  padding: 0;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.room-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.available-icon {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.today-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.pending-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
}

.timeline-card {
  min-height: 400px;
}

.room-status-card {
  min-height: 400px;
}

.meeting-card {
  margin-bottom: 10px;
}

.meeting-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.meeting-theme {
  font-weight: bold;
  font-size: 15px;
  color: #303133;
}

.meeting-info {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  font-size: 13px;
  color: #606266;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.room-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.room-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  transition: all 0.3s;
}

.room-item.available {
  background-color: #f0f9eb;
  border-color: #67c23a;
}

.room-item.occupied {
  background-color: #fef0f0;
  border-color: #f56c6c;
}

.room-name {
  font-weight: bold;
  color: #303133;
  margin-bottom: 5px;
}

.room-detail {
  font-size: 12px;
  color: #909399;
}
</style>