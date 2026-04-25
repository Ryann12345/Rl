<template>
  <div class="reservation-container">
    <el-row :gutter="20">
      <el-col :span="8">
        <el-card class="rooms-card">
          <template #header>
            <span class="card-title">选择会议室</span>
          </template>
          <div class="room-select-list">
            <div
              v-for="room in meetingRooms"
              :key="room.id"
              class="room-select-item"
              :class="{ active: selectedRoom?.id === room.id }"
              @click="selectRoom(room)"
            >
              <div class="room-select-header">
                <span class="room-select-name">{{ room.name }}</span>
                <el-tag :type="isRoomAvailableToday(room.id) ? 'success' : 'danger'" size="small">
                  {{ isRoomAvailableToday(room.id) ? '空闲' : '占用' }}
                </el-tag>
              </div>
              <div class="room-select-info">
                <span>{{ room.floor }} | 容纳{{ room.capacity }}人</span>
              </div>
              <div class="room-select-equipment">
                <el-tag v-for="(eq, idx) in room.equipment.slice(0, 3)" :key="idx" size="small" type="info">
                  {{ eq }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span class="card-title">预约会议室</span>
              <el-date-picker
                v-model="selectedDate"
                type="date"
                placeholder="选择日期"
                :clearable="false"
                @change="handleDateChange"
              />
            </div>
          </template>

          <div v-if="selectedRoom" class="time-slot-section">
            <div class="time-slot-header">
              <span>时间段选择（{{ selectedRoom.name }}）</span>
              <div class="legend">
                <span class="legend-item"><span class="dot available"></span> 可选</span>
                <span class="legend-item"><span class="dot occupied"></span> 已占用</span>
                <span class="legend-item"><span class="dot selected"></span> 已选择</span>
              </div>
            </div>
            
            <div class="time-slots">
              <div
                v-for="slot in timeSlots"
                :key="slot.value"
                class="time-slot"
                :class="getSlotClass(slot)"
                @click="selectTimeSlot(slot)"
              >
                <span class="slot-time">{{ slot.label }}</span>
                <span v-if="slot.occupied" class="slot-meeting">{{ slot.meetingTheme }}</span>
              </div>
            </div>

            <div v-if="selectedSlots.length > 0" class="selected-info">
              <el-alert :title="`已选择: ${getSelectedTimeRange()}`" type="info" :closable="false" />
            </div>
          </div>

          <el-divider v-if="selectedRoom" />

          <el-form
            v-if="selectedRoom"
            :model="reservationForm"
            :rules="rules"
            ref="formRef"
            label-width="100px"
            class="reservation-form"
          >
            <el-form-item label="会议主题" prop="theme">
              <el-input v-model="reservationForm.theme" placeholder="请输入会议主题" />
            </el-form-item>
            <el-form-item label="主持人" prop="organizerName">
              <el-select v-model="reservationForm.organizerName" placeholder="请选择主持人" filterable style="width: 100%">
                <el-option v-for="user in users" :key="user.id" :label="user.name" :value="user.name" />
              </el-select>
            </el-form-item>
            <el-form-item label="参会人员">
              <el-select
                v-model="reservationForm.participants"
                multiple
                filterable
                placeholder="请选择参会人员"
                style="width: 100%"
              >
                <el-option v-for="user in users" :key="user.id" :label="user.name" :value="user.name" />
              </el-select>
            </el-form-item>
            <el-form-item label="会议描述">
              <el-input
                v-model="reservationForm.description"
                type="textarea"
                :rows="3"
                placeholder="请输入会议描述"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="submitReservation" :loading="submitting">
                提交预约
              </el-button>
              <el-button @click="resetForm">重置</el-button>
            </el-form-item>
          </el-form>

          <el-empty v-else description="请先选择会议室" />
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="conflictDialogVisible" title="预约冲突提醒" width="500px">
      <el-alert title="预约时间段存在冲突" type="error" :closable="false" style="margin-bottom: 20px" />
      <div class="conflict-info">
        <p><strong>会议室：</strong>{{ conflictInfo?.roomName }}</p>
        <p><strong>日期：</strong>{{ conflictInfo?.date }}</p>
        <p><strong>冲突时间段：</strong>{{ conflictInfo?.timeRange }}</p>
        <p><strong>冲突会议：</strong>{{ conflictInfo?.meetingTheme }}</p>
      </div>
      <template #footer>
        <el-button @click="conflictDialogVisible = false">我知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { 
  getMeetingRooms, 
  getReservations, 
  setReservations, 
  getUsers, 
  initDefaultData 
} from '@/utils/storage'

const route = useRoute()
const meetingRooms = ref([])
const reservations = ref([])
const users = ref([])
const selectedRoom = ref(null)
const selectedDate = ref(dayjs().toDate())
const selectedSlots = ref([])
const formRef = ref(null)
const submitting = ref(false)
const conflictDialogVisible = ref(false)
const conflictInfo = ref(null)

const timeSlots = computed(() => {
  const slots = []
  for (let hour = 8; hour < 20; hour++) {
    const startHour = String(hour).padStart(2, '0')
    const endHour = String(hour + 1).padStart(2, '0')
    const timeStr = `${startHour}:00-${endHour}:00`
    
    const occupiedReservation = reservations.value.find(r => {
      if (r.meetingRoomId !== selectedRoom.value?.id) return false
      if (r.date !== dayjs(selectedDate.value).format('YYYY-MM-DD')) return false
      if (r.status !== 'approved' && r.status !== 'pending') return false
      
      const slotStart = `${startHour}:00`
      const slotEnd = `${endHour}:00`
      
      return !(slotEnd <= r.startTime || slotStart >= r.endTime)
    })
    
    slots.push({
      value: hour,
      label: timeStr,
      occupied: !!occupiedReservation,
      meetingTheme: occupiedReservation?.theme
    })
  }
  return slots
})

const reservationForm = reactive({
  theme: '',
  organizerName: '',
  participants: [],
  description: ''
})

const rules = {
  theme: [{ required: true, message: '请输入会议主题', trigger: 'blur' }],
  organizerName: [{ required: true, message: '请选择主持人', trigger: 'change' }]
}

function isRoomAvailableToday(roomId) {
  const today = dayjs().format('YYYY-MM-DD')
  const now = dayjs().format('HH:mm')
  const roomMeetings = reservations.value.filter(r => 
    r.meetingRoomId === roomId && 
    r.date === today && 
    r.status === 'approved' &&
    r.startTime <= now && 
    r.endTime >= now
  )
  return roomMeetings.length === 0
}

function selectRoom(room) {
  selectedRoom.value = room
  selectedSlots.value = []
}

function getSlotClass(slot) {
  if (selectedSlots.value.includes(slot.value)) return 'selected'
  if (slot.occupied) return 'occupied'
  return 'available'
}

function selectTimeSlot(slot) {
  if (slot.occupied) return
  
  const index = selectedSlots.value.indexOf(slot.value)
  if (index > -1) {
    selectedSlots.value.splice(index, 1)
  } else {
    selectedSlots.value.push(slot.value)
  }
  selectedSlots.value.sort((a, b) => a - b)
}

function getSelectedTimeRange() {
  if (selectedSlots.value.length === 0) return ''
  const sorted = [...selectedSlots.value].sort((a, b) => a - b)
  const startHour = String(sorted[0]).padStart(2, '0')
  const endHour = String(sorted[sorted.length - 1] + 1).padStart(2, '0')
  return `${startHour}:00 - ${endHour}:00`
}

function checkConflict() {
  if (selectedSlots.value.length === 0) return null
  
  const sorted = [...selectedSlots.value].sort((a, b) => a - b)
  const startHour = String(sorted[0]).padStart(2, '0')
  const endHour = String(sorted[sorted.length - 1] + 1).padStart(2, '0')
  const newStartTime = `${startHour}:00`
  const newEndTime = `${endHour}:00`
  const date = dayjs(selectedDate.value).format('YYYY-MM-DD')
  
  const conflict = reservations.value.find(r => {
    if (r.meetingRoomId !== selectedRoom.value.id) return false
    if (r.date !== date) return false
    if (r.status !== 'approved' && r.status !== 'pending') return false
    
    return !(newEndTime <= r.startTime || newStartTime >= r.endTime)
  })
  
  if (conflict) {
    return {
      roomName: selectedRoom.value.name,
      date: date,
      timeRange: `${conflict.startTime} - ${conflict.endTime}`,
      meetingTheme: conflict.theme
    }
  }
  return null
}

function submitReservation() {
  if (selectedSlots.value.length === 0) {
    ElMessage.warning('请选择时间段')
    return
  }
  
  formRef.value.validate((valid) => {
    if (valid) {
      const conflict = checkConflict()
      if (conflict) {
        conflictInfo.value = conflict
        conflictDialogVisible.value = true
        return
      }
      
      submitting.value = true
      
      const sorted = [...selectedSlots.value].sort((a, b) => a - b)
      const startHour = String(sorted[0]).padStart(2, '0')
      const endHour = String(sorted[sorted.length - 1] + 1).padStart(2, '0')
      
      const maxId = Math.max(...reservations.value.map(r => r.id), 0)
      
      const newReservation = {
        id: maxId + 1,
        meetingRoomId: selectedRoom.value.id,
        meetingRoomName: selectedRoom.value.name,
        theme: reservationForm.theme,
        date: dayjs(selectedDate.value).format('YYYY-MM-DD'),
        startTime: `${startHour}:00`,
        endTime: `${endHour}:00`,
        organizerId: 1,
        organizerName: reservationForm.organizerName,
        participants: reservationForm.participants,
        description: reservationForm.description,
        status: 'pending',
        checkinStatus: 'unchecked',
        createdAt: new Date().toISOString()
      }
      
      reservations.value.push(newReservation)
      setReservations(reservations.value)
      
      ElMessage.success('预约提交成功，请等待审核')
      submitting.value = false
      resetForm()
    }
  })
}

function resetForm() {
  formRef.value?.resetFields()
  reservationForm.theme = ''
  reservationForm.organizerName = ''
  reservationForm.participants = []
  reservationForm.description = ''
  selectedSlots.value = []
}

function handleDateChange() {
  selectedSlots.value = []
}

onMounted(() => {
  initDefaultData()
  meetingRooms.value = getMeetingRooms()
  reservations.value = getReservations()
  users.value = getUsers()
  
  if (route.query.roomId) {
    const room = meetingRooms.value.find(r => r.id === Number(route.query.roomId))
    if (room) {
      selectedRoom.value = room
    }
  }
})
</script>

<style scoped>
.reservation-container {
  padding: 0;
}

.rooms-card {
  height: 100%;
}

.card-title {
  font-weight: bold;
  font-size: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.room-select-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.room-select-item {
  padding: 15px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.room-select-item:hover {
  border-color: #409eff;
}

.room-select-item.active {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.room-select-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.room-select-name {
  font-weight: bold;
  font-size: 15px;
}

.room-select-info {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.time-slot-section {
  margin-bottom: 20px;
}

.time-slot-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  font-weight: bold;
}

.legend {
  display: flex;
  gap: 20px;
  font-size: 13px;
  color: #606266;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.dot.available {
  background-color: #67c23a;
}

.dot.occupied {
  background-color: #f56c6c;
}

.dot.selected {
  background-color: #409eff;
}

.time-slots {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.time-slot {
  padding: 12px 10px;
  border-radius: 6px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #dcdfe6;
}

.time-slot.available {
  background-color: #f0f9eb;
  border-color: #67c23a;
}

.time-slot.available:hover {
  background-color: #e1f3d8;
}

.time-slot.occupied {
  background-color: #fef0f0;
  border-color: #f56c6c;
  cursor: not-allowed;
}

.time-slot.selected {
  background-color: #ecf5ff;
  border-color: #409eff;
}

.slot-time {
  display: block;
  font-weight: bold;
  font-size: 14px;
}

.slot-meeting {
  display: block;
  font-size: 11px;
  color: #909399;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selected-info {
  margin-top: 15px;
}

.reservation-form {
  max-width: 600px;
}

.conflict-info {
  line-height: 2;
  font-size: 14px;
}

.conflict-info p {
  margin: 0;
}
</style>