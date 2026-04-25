<template>
  <div class="face-checkin-container">
    <el-row :gutter="20">
      <el-col :span="10">
        <el-card>
          <template #header>
            <div class="card-header">
              <span class="card-title">人脸签到</span>
              <el-tag type="info" size="small">{{ currentTime }}</el-tag>
            </div>
          </template>

          <div class="checkin-area">
            <div class="camera-display">
              <div class="camera-placeholder" v-if="!checkingIn && !checkinResult">
                <el-icon :size="100" color="#409eff"><User /></el-icon>
                <p class="placeholder-text">请对准摄像头进行人脸签到</p>
                <p class="placeholder-tip">支持：已录入人脸的参会人员</p>
              </div>
              
              <div class="checking-animation" v-if="checkingIn">
                <div class="scan-line"></div>
                <el-icon :size="100" color="#409eff"><User /></el-icon>
                <p class="checking-text">正在识别中...</p>
              </div>
              
              <div class="checkin-result" v-else-if="checkinResult">
                <div class="result-icon" :class="checkinResult.success ? 'success' : 'error'">
                  <el-icon :size="80">
                    <CircleCheck v-if="checkinResult.success" />
                    <CircleClose v-else />
                  </el-icon>
                </div>
                <p class="result-text">{{ checkinResult.message }}</p>
              </div>
            </div>

            <div class="checkin-controls">
              <el-button type="primary" size="large" @click="startCheckin" :loading="checkingIn">
                <el-icon><Promotion /></el-icon>
                开始签到
              </el-button>
              <el-button size="large" @click="resetCheckin">
                重置
              </el-button>
            </div>
          </div>

          <el-divider />

          <div class="meeting-select-section">
            <h4>选择会议</h4>
            <el-select
              v-model="selectedMeetingId"
              placeholder="请选择当前要签到的会议"
              style="width: 100%"
              clearable
              @change="handleMeetingChange"
            >
              <el-option
                v-for="meeting in todayMeetings"
                :key="meeting.id"
                :label="`${meeting.theme} - ${meeting.meetingRoomName}`"
                :value="meeting.id"
              />
            </el-select>
            
            <div v-if="selectedMeeting" class="selected-meeting-info">
              <el-descriptions :column="1" border size="small" style="margin-top: 15px">
                <el-descriptions-item label="会议主题">{{ selectedMeeting.theme }}</el-descriptions-item>
                <el-descriptions-item label="会议室">{{ selectedMeeting.meetingRoomName }}</el-descriptions-item>
                <el-descriptions-item label="时间">
                  {{ selectedMeeting.date }} {{ selectedMeeting.startTime }} - {{ selectedMeeting.endTime }}
                </el-descriptions-item>
                <el-descriptions-item label="主持人">{{ selectedMeeting.organizerName }}</el-descriptions-item>
                <el-descriptions-item label="参会人员">
                  <el-tag v-for="(p, idx) in selectedMeeting.participants" :key="idx" size="small" style="margin-right: 5px">
                    {{ p }}
                  </el-tag>
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="14">
        <el-card>
          <template #header>
            <div class="card-header">
              <span class="card-title">签到记录</span>
              <el-select
                v-model="filterStatus"
                placeholder="筛选状态"
                style="width: 120px"
                clearable
              >
                <el-option label="已签到" value="checked" />
                <el-option label="未签到" value="unchecked" />
              </el-select>
            </div>
          </template>

          <el-table :data="filteredCheckinRecords" style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" align="center" />
            <el-table-column prop="theme" label="会议主题" min-width="180" />
            <el-table-column prop="meetingRoomName" label="会议室" width="120" />
            <el-table-column prop="date" label="日期" width="120" />
            <el-table-column prop="time" label="时间" width="150">
              <template #default="scope">
                {{ scope.row.startTime }} - {{ scope.row.endTime }}
              </template>
            </el-table-column>
            <el-table-column label="签到状态" width="100" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.checkinStatus === 'checked' ? 'success' : 'warning'" size="small">
                  {{ scope.row.checkinStatus === 'checked' ? '已签到' : '未签到' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="checkinTime" label="签到时间" width="180">
              <template #default="scope">
                <span v-if="scope.row.checkinStatus === 'checked'">{{ scope.row.checkinTime }}</span>
                <span v-else class="text-muted">-</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100" align="center">
              <template #default="scope">
                <el-button
                  v-if="scope.row.checkinStatus !== 'checked'"
                  type="primary"
                  link
                  size="small"
                  @click="manualCheckin(scope.row)"
                >
                  手动签到
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { getReservations, setReservations, getFaceRecords, getUsers, initDefaultData } from '@/utils/storage'

const reservations = ref([])
const faceRecords = ref([])
const users = ref([])
const selectedMeetingId = ref(null)
const checkingIn = ref(false)
const checkinResult = ref(null)
const filterStatus = ref('')
const currentTime = ref(dayjs().format('HH:mm:ss'))

let timeInterval = null

const selectedMeeting = computed(() => {
  return reservations.value.find(r => r.id === selectedMeetingId.value)
})

const todayMeetings = computed(() => {
  const today = dayjs().format('YYYY-MM-DD')
  return reservations.value.filter(r => r.date === today && r.status === 'approved')
})

const filteredCheckinRecords = computed(() => {
  let records = todayMeetings.value
  if (filterStatus.value) {
    records = records.filter(r => r.checkinStatus === filterStatus.value)
  }
  return records
})

function updateTime() {
  currentTime.value = dayjs().format('HH:mm:ss')
}

function handleMeetingChange() {
  checkinResult.value = null
}

function startCheckin() {
  if (!selectedMeetingId.value) {
    ElMessage.warning('请先选择要签到的会议')
    return
  }
  
  const meeting = reservations.value.find(r => r.id === selectedMeetingId.value)
  if (meeting.checkinStatus === 'checked') {
    ElMessage.warning('该会议已签到')
    return
  }
  
  const registeredParticipants = meeting.participants.filter(p => {
    const user = users.value.find(u => u.name === p)
    return user && user.faceStatus === 'registered'
  })
  
  if (registeredParticipants.length === 0) {
    ElMessage.warning('该会议没有已录入人脸的参会人员，无法签到')
    return
  }
  
  checkingIn.value = true
  checkinResult.value = null
  
  setTimeout(() => {
    const success = Math.random() > 0.1
    
    if (success) {
      const randomParticipant = registeredParticipants[Math.floor(Math.random() * registeredParticipants.length)]
      
      const meetingIndex = reservations.value.findIndex(r => r.id === selectedMeetingId.value)
      if (meetingIndex > -1) {
        reservations.value[meetingIndex].checkinStatus = 'checked'
        reservations.value[meetingIndex].checkinTime = dayjs().format('YYYY-MM-DD HH:mm:ss')
        reservations.value[meetingIndex].checkinUser = randomParticipant
        setReservations(reservations.value)
      }
      
      checkinResult.value = {
        success: true,
        message: `签到成功！欢迎 ${randomParticipant}`
      }
      ElMessage.success('签到成功')
    } else {
      checkinResult.value = {
        success: false,
        message: '人脸识别失败，请重试'
      }
      ElMessage.error('人脸识别失败')
    }
    
    checkingIn.value = false
  }, 2000)
}

function resetCheckin() {
  checkinResult.value = null
  selectedMeetingId.value = null
}

function manualCheckin(row) {
  const meetingIndex = reservations.value.findIndex(r => r.id === row.id)
  if (meetingIndex > -1) {
    reservations.value[meetingIndex].checkinStatus = 'checked'
    reservations.value[meetingIndex].checkinTime = dayjs().format('YYYY-MM-DD HH:mm:ss')
    setReservations(reservations.value)
    ElMessage.success('手动签到成功')
  }
}

onMounted(() => {
  initDefaultData()
  reservations.value = getReservations()
  faceRecords.value = getFaceRecords()
  users.value = getUsers()
  
  timeInterval = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})
</script>

<style scoped>
.face-checkin-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-weight: bold;
  font-size: 16px;
}

.checkin-area {
  margin-bottom: 20px;
}

.camera-display {
  height: 280px;
  background-color: #f5f7fa;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.camera-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.placeholder-text {
  color: #606266;
  font-size: 16px;
  font-weight: 500;
}

.placeholder-tip {
  color: #909399;
  font-size: 12px;
}

.checking-animation {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  position: relative;
}

.scan-line {
  position: absolute;
  top: 0;
  left: -50%;
  width: 200%;
  height: 3px;
  background: linear-gradient(90deg, transparent, #409eff, transparent);
  animation: scan 2s linear infinite;
}

@keyframes scan {
  0% {
    top: 0;
  }
  100% {
    top: 100%;
  }
}

.checking-text {
  color: #409eff;
  font-size: 16px;
  font-weight: 500;
}

.checkin-result {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.result-icon {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.result-icon.success {
  background-color: #f0f9eb;
  color: #67c23a;
}

.result-icon.error {
  background-color: #fef0f0;
  color: #f56c6c;
}

.result-text {
  font-size: 18px;
  font-weight: 500;
}

.checkin-controls {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin-top: 20px;
}

.meeting-select-section h4 {
  margin-bottom: 15px;
  color: #303133;
}

.selected-meeting-info {
  margin-top: 15px;
}

.text-muted {
  color: #909399;
}
</style>