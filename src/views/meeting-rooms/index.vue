<template>
  <div class="meeting-rooms-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>会议室列表</span>
          <el-button type="primary" @click="handleAddRoom">
            <el-icon><Plus /></el-icon>
            添加会议室
          </el-button>
        </div>
      </template>
      
      <el-table :data="meetingRooms" style="width: 100%" v-loading="false">
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column prop="name" label="会议室名称" min-width="150" />
        <el-table-column prop="floor" label="楼层" width="100" align="center" />
        <el-table-column prop="capacity" label="容纳人数" width="100" align="center">
          <template #default="scope">
            <el-tag type="primary" size="small">{{ scope.row.capacity }}人</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="equipment" label="设备" min-width="200">
          <template #default="scope">
            <div class="equipment-tags">
              <el-tag
                v-for="(item, index) in scope.row.equipment"
                :key="index"
                size="small"
                style="margin-right: 5px; margin-bottom: 5px"
              >
                {{ item }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="isRoomAvailable(scope.row.id) ? 'success' : 'danger'" size="small">
              {{ isRoomAvailable(scope.row.id) ? '空闲' : '使用中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="handleEditRoom(scope.row)">
              编辑
            </el-button>
            <el-button type="primary" link size="small" @click="handleReservation(scope.row)">
              预约
            </el-button>
            <el-button type="danger" link size="small" @click="handleDeleteRoom(scope.row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form :model="roomForm" :rules="rules" ref="roomFormRef" label-width="100px">
        <el-form-item label="会议室名称" prop="name">
          <el-input v-model="roomForm.name" placeholder="请输入会议室名称" />
        </el-form-item>
        <el-form-item label="楼层" prop="floor">
          <el-input v-model="roomForm.floor" placeholder="请输入楼层，如：3楼" />
        </el-form-item>
        <el-form-item label="容纳人数" prop="capacity">
          <el-input-number v-model="roomForm.capacity" :min="1" :max="200" />
        </el-form-item>
        <el-form-item label="设备" prop="equipment">
          <el-select
            v-model="roomForm.equipment"
            multiple
            filterable
            allow-create
            placeholder="选择或输入设备"
            style="width: 100%"
          >
            <el-option label="投影仪" value="投影仪" />
            <el-option label="白板" value="白板" />
            <el-option label="视频会议系统" value="视频会议系统" />
            <el-option label="音响系统" value="音响系统" />
            <el-option label="电子白板" value="电子白板" />
            <el-option label="录音设备" value="录音设备" />
            <el-option label="灯光系统" value="灯光系统" />
            <el-option label="直播设备" value="直播设备" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="roomForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入会议室描述"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getMeetingRooms, setMeetingRooms, getReservations, initDefaultData } from '@/utils/storage'
import dayjs from 'dayjs'

const router = useRouter()
const meetingRooms = ref([])
const reservations = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const roomFormRef = ref(null)

const dialogTitle = computed(() => isEdit.value ? '编辑会议室' : '添加会议室')

const roomForm = reactive({
  id: null,
  name: '',
  floor: '',
  capacity: 10,
  equipment: [],
  description: ''
})

const rules = {
  name: [{ required: true, message: '请输入会议室名称', trigger: 'blur' }],
  floor: [{ required: true, message: '请输入楼层', trigger: 'blur' }],
  capacity: [{ required: true, message: '请输入容纳人数', trigger: 'blur' }]
}

function isRoomAvailable(roomId) {
  const now = dayjs().format('HH:mm')
  const today = dayjs().format('YYYY-MM-DD')
  const roomMeetings = reservations.value.filter(r => 
    r.meetingRoomId === roomId && 
    r.date === today && 
    r.status === 'approved' &&
    r.startTime <= now && 
    r.endTime >= now
  )
  return roomMeetings.length === 0
}

function handleAddRoom() {
  isEdit.value = false
  Object.assign(roomForm, {
    id: null,
    name: '',
    floor: '',
    capacity: 10,
    equipment: [],
    description: ''
  })
  dialogVisible.value = true
}

function handleEditRoom(row) {
  isEdit.value = true
  Object.assign(roomForm, {
    id: row.id,
    name: row.name,
    floor: row.floor,
    capacity: row.capacity,
    equipment: [...row.equipment],
    description: row.description
  })
  dialogVisible.value = true
}

function handleReservation(row) {
  router.push(`/reservation?roomId=${row.id}`)
}

function handleDeleteRoom(row) {
  ElMessageBox.confirm('确定要删除该会议室吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    const index = meetingRooms.value.findIndex(r => r.id === row.id)
    if (index > -1) {
      meetingRooms.value.splice(index, 1)
      setMeetingRooms(meetingRooms.value)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

function submitForm() {
  roomFormRef.value.validate((valid) => {
    if (valid) {
      if (isEdit.value) {
        const index = meetingRooms.value.findIndex(r => r.id === roomForm.id)
        if (index > -1) {
          meetingRooms.value[index] = { ...meetingRooms.value[index], ...roomForm }
        }
        ElMessage.success('编辑成功')
      } else {
        const maxId = Math.max(...meetingRooms.value.map(r => r.id), 0)
        meetingRooms.value.push({
          ...roomForm,
          id: maxId + 1,
          status: 'available'
        })
        ElMessage.success('添加成功')
      }
      setMeetingRooms(meetingRooms.value)
      dialogVisible.value = false
    }
  })
}

onMounted(() => {
  initDefaultData()
  meetingRooms.value = getMeetingRooms()
  reservations.value = getReservations()
})
</script>

<style scoped>
.meeting-rooms-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
}

.equipment-tags {
  display: flex;
  flex-wrap: wrap;
}
</style>