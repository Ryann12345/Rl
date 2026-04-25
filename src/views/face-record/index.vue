<template>
  <div class="face-record-container">
    <el-row :gutter="20">
      <el-col :span="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span class="card-title">人员列表</span>
              <el-input
                v-model="searchKeyword"
                placeholder="搜索姓名或部门"
                style="width: 250px"
                clearable
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </div>
          </template>

          <el-table :data="filteredUsers" style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" align="center" />
            <el-table-column prop="name" label="姓名" width="120" />
            <el-table-column prop="department" label="部门" width="150" />
            <el-table-column prop="position" label="职位" width="120" />
            <el-table-column prop="phone" label="电话" width="150" />
            <el-table-column label="人脸状态" width="120" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.faceStatus === 'registered' ? 'success' : 'warning'" size="small">
                  {{ scope.row.faceStatus === 'registered' ? '已录入' : '未录入' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" align="center">
              <template #default="scope">
                <el-button
                  v-if="scope.row.faceStatus !== 'registered'"
                  type="primary"
                  link
                  size="small"
                  @click="handleFaceRecord(scope.row)"
                >
                  录入人脸
                </el-button>
                <el-button
                  v-else
                  type="success"
                  link
                  size="small"
                  @click="handleViewFace(scope.row)"
                >
                  查看
                </el-button>
                <el-button
                  v-if="scope.row.faceStatus === 'registered'"
                  type="warning"
                  link
                  size="small"
                  @click="handleUpdateFace(scope.row)"
                >
                  更新
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>
            <span class="card-title">人脸录入区域</span>
          </template>

          <div class="face-capture-area">
            <div class="camera-placeholder" v-if="!capturedImage">
              <el-icon :size="80" color="#909399"><Camera /></el-icon>
              <p class="placeholder-text">请点击下方按钮进行人脸录入</p>
            </div>
            <div class="captured-image" v-else>
              <el-avatar :size="200" :src="capturedImage" />
            </div>
          </div>

          <div class="capture-controls">
            <el-button
              type="primary"
              @click="captureFace"
              :loading="capturing"
              :disabled="!selectedUser"
            >
              <el-icon><Camera /></el-icon>
              模拟拍照
            </el-button>
            <el-button
              type="success"
              @click="saveFaceRecord"
              :disabled="!capturedImage || !selectedUser"
            >
              <el-icon><Check /></el-icon>
              保存录入
            </el-button>
            <el-button @click="resetCapture" :disabled="!capturedImage">
              重置
            </el-button>
          </div>

          <el-divider v-if="selectedUser" />

          <div v-if="selectedUser" class="selected-user-info">
            <h4>当前选中人员</h4>
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="姓名">{{ selectedUser.name }}</el-descriptions-item>
              <el-descriptions-item label="部门">{{ selectedUser.department }}</el-descriptions-item>
              <el-descriptions-item label="职位">{{ selectedUser.position }}</el-descriptions-item>
              <el-descriptions-item label="电话">{{ selectedUser.phone }}</el-descriptions-item>
            </el-descriptions>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="viewFaceDialogVisible" title="人脸信息查看" width="400px">
      <div class="face-detail-view">
        <div class="face-avatar">
          <el-avatar :size="150" :src="viewingFace?.faceImage" />
        </div>
        <el-descriptions :column="1" border style="margin-top: 20px">
          <el-descriptions-item label="姓名">{{ viewingUser?.name }}</el-descriptions-item>
          <el-descriptions-item label="部门">{{ viewingUser?.department }}</el-descriptions-item>
          <el-descriptions-item label="录入时间">{{ viewingFace?.recordedAt }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getUsers, setUsers, getFaceRecords, setFaceRecords, initDefaultData } from '@/utils/storage'
import dayjs from 'dayjs'

const users = ref([])
const faceRecords = ref([])
const searchKeyword = ref('')
const selectedUser = ref(null)
const capturedImage = ref('')
const capturing = ref(false)
const viewFaceDialogVisible = ref(false)
const viewingUser = ref(null)
const viewingFace = ref(null)

const filteredUsers = computed(() => {
  if (!searchKeyword.value) return users.value
  const keyword = searchKeyword.value.toLowerCase()
  return users.value.filter(u => 
    u.name.toLowerCase().includes(keyword) || 
    u.department.toLowerCase().includes(keyword)
  )
})

function generateFaceImage() {
  const colors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399']
  const randomColor = colors[Math.floor(Math.random() * colors.length)]
  
  const canvas = document.createElement('canvas')
  canvas.width = 200
  canvas.height = 200
  const ctx = canvas.getContext('2d')
  
  ctx.fillStyle = randomColor
  ctx.beginPath()
  ctx.arc(100, 100, 90, 0, Math.PI * 2)
  ctx.fill()
  
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(70, 80, 15, 0, Math.PI * 2)
  ctx.arc(130, 80, 15, 0, Math.PI * 2)
  ctx.fill()
  
  ctx.fillStyle = '#333'
  ctx.beginPath()
  ctx.arc(70, 80, 8, 0, Math.PI * 2)
  ctx.arc(130, 80, 8, 0, Math.PI * 2)
  ctx.fill()
  
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(100, 100, 40, 0.2 * Math.PI, 0.8 * Math.PI)
  ctx.stroke()
  
  return canvas.toDataURL('image/png')
}

function handleFaceRecord(user) {
  selectedUser.value = user
  capturedImage.value = ''
}

function handleViewFace(user) {
  viewingUser.value = user
  const face = faceRecords.value.find(f => f.userId === user.id)
  viewingFace.value = face
  viewFaceDialogVisible.value = true
}

function handleUpdateFace(user) {
  selectedUser.value = user
  capturedImage.value = ''
}

function captureFace() {
  if (!selectedUser.value) {
    ElMessage.warning('请先选择要录入的人员')
    return
  }
  
  capturing.value = true
  
  setTimeout(() => {
    capturedImage.value = generateFaceImage()
    capturing.value = false
    ElMessage.success('人脸拍摄成功')
  }, 1500)
}

function saveFaceRecord() {
  if (!selectedUser.value || !capturedImage.value) return
  
  const existingRecord = faceRecords.value.find(f => f.userId === selectedUser.value.id)
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss')
  
  if (existingRecord) {
    existingRecord.faceImage = capturedImage.value
    existingRecord.updatedAt = now
  } else {
    faceRecords.value.push({
      id: faceRecords.value.length + 1,
      userId: selectedUser.value.id,
      userName: selectedUser.value.name,
      faceImage: capturedImage.value,
      recordedAt: now,
      updatedAt: now
    })
  }
  
  const userIndex = users.value.findIndex(u => u.id === selectedUser.value.id)
  if (userIndex > -1) {
    users.value[userIndex].faceStatus = 'registered'
  }
  
  setFaceRecords(faceRecords.value)
  setUsers(users.value)
  
  ElMessage.success('人脸录入成功')
  resetCapture()
}

function resetCapture() {
  capturedImage.value = ''
  selectedUser.value = null
}

onMounted(() => {
  initDefaultData()
  users.value = getUsers()
  faceRecords.value = getFaceRecords()
})
</script>

<style scoped>
.face-record-container {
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

.face-capture-area {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 250px;
  background-color: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 20px;
}

.camera-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.placeholder-text {
  color: #909399;
  font-size: 14px;
}

.captured-image {
  padding: 20px;
}

.capture-controls {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.selected-user-info h4 {
  margin-bottom: 15px;
  color: #303133;
}

.face-detail-view {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.face-avatar {
  margin-bottom: 10px;
}
</style>