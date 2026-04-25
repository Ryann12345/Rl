<template>
  <div class="records-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="card-title">预约记录</span>
        </div>
      </template>

      <div class="filter-section">
        <el-form :inline="true" :model="filterForm">
          <el-form-item label="会议室">
            <el-select v-model="filterForm.meetingRoomId" placeholder="全部会议室" clearable style="width: 150px">
              <el-option v-for="room in meetingRooms" :key="room.id" :label="room.name" :value="room.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="filterForm.status" placeholder="全部状态" clearable style="width: 120px">
              <el-option label="待审核" value="pending" />
              <el-option label="已通过" value="approved" />
              <el-option label="已拒绝" value="rejected" />
            </el-select>
          </el-form-item>
          <el-form-item label="日期范围">
            <el-date-picker
              v-model="filterForm.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              style="width: 260px"
            />
          </el-form-item>
          <el-form-item>
            <el-input
              v-model="filterForm.keyword"
              placeholder="搜索会议主题/主持人"
              clearable
              style="width: 200px"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-table :data="filteredRecords" style="width: 100%" v-loading="false">
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column prop="theme" label="会议主题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="meetingRoomName" label="会议室" width="120" />
        <el-table-column prop="date" label="日期" width="120" />
        <el-table-column label="时间" width="150">
          <template #default="scope">
            {{ scope.row.startTime }} - {{ scope.row.endTime }}
          </template>
        </el-table-column>
        <el-table-column prop="organizerName" label="主持人" width="100" />
        <el-table-column label="签到状态" width="100" align="center">
          <template #default="scope">
            <el-tag
              v-if="scope.row.status === 'approved'"
              :type="scope.row.checkinStatus === 'checked' ? 'success' : 'warning'"
              size="small"
            >
              {{ scope.row.checkinStatus === 'checked' ? '已签到' : '未签到' }}
            </el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="审核状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)" size="small">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="handleView(scope.row)">
              详情
            </el-button>
            <el-button
              v-if="scope.row.status === 'pending'"
              type="warning"
              link
              size="small"
              @click="handleCancel(scope.row)"
            >
              取消
            </el-button>
            <el-button
              v-if="scope.row.status === 'approved' && scope.row.checkinStatus !== 'checked'"
              type="danger"
              link
              size="small"
              @click="handleDelete(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-section">
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="detailDialogVisible" title="预约详情" width="600px">
      <el-descriptions :column="2" border v-if="currentRecord">
        <el-descriptions-item label="会议主题" :span="2">{{ currentRecord.theme }}</el-descriptions-item>
        <el-descriptions-item label="会议室">{{ currentRecord.meetingRoomName }}</el-descriptions-item>
        <el-descriptions-item label="主持人">{{ currentRecord.organizerName }}</el-descriptions-item>
        <el-descriptions-item label="日期">{{ currentRecord.date }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ currentRecord.startTime }} - {{ currentRecord.endTime }}</el-descriptions-item>
        <el-descriptions-item label="审核状态">
          <el-tag :type="getStatusType(currentRecord.status)" size="small">
            {{ getStatusText(currentRecord.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="签到状态">
          <el-tag
            v-if="currentRecord.status === 'approved'"
            :type="currentRecord.checkinStatus === 'checked' ? 'success' : 'warning'"
            size="small"
          >
            {{ currentRecord.checkinStatus === 'checked' ? '已签到' : '未签到' }}
          </el-tag>
          <span v-else class="text-muted">-</span>
        </el-descriptions-item>
        <el-descriptions-item label="参会人员" :span="2">
          <el-tag v-for="(p, idx) in currentRecord.participants" :key="idx" size="small" style="margin-right: 5px">
            {{ p }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="会议描述" :span="2">
          {{ currentRecord.description || '暂无描述' }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="2">
          {{ formatDateTime(currentRecord.createdAt) }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import { getMeetingRooms, getReservations, setReservations, initDefaultData } from '@/utils/storage'

const meetingRooms = ref([])
const reservations = ref([])
const detailDialogVisible = ref(false)
const currentRecord = ref(null)

const filterForm = reactive({
  meetingRoomId: null,
  status: '',
  dateRange: null,
  keyword: ''
})

const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

const filteredRecords = computed(() => {
  let records = [...reservations.value]
  
  if (filterForm.meetingRoomId) {
    records = records.filter(r => r.meetingRoomId === filterForm.meetingRoomId)
  }
  
  if (filterForm.status) {
    records = records.filter(r => r.status === filterForm.status)
  }
  
  if (filterForm.dateRange && filterForm.dateRange.length === 2) {
    const [startDate, endDate] = filterForm.dateRange
    records = records.filter(r => r.date >= startDate && r.date <= endDate)
  }
  
  if (filterForm.keyword) {
    const keyword = filterForm.keyword.toLowerCase()
    records = records.filter(r => 
      r.theme.toLowerCase().includes(keyword) ||
      r.organizerName.toLowerCase().includes(keyword)
    )
  }
  
  records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  
  pagination.total = records.length
  
  const start = (pagination.currentPage - 1) * pagination.pageSize
  const end = start + pagination.pageSize
  
  return records.slice(start, end)
})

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

function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  return dayjs(dateStr).format('YYYY-MM-DD HH:mm:ss')
}

function handleSearch() {
  pagination.currentPage = 1
}

function handleReset() {
  filterForm.meetingRoomId = null
  filterForm.status = ''
  filterForm.dateRange = null
  filterForm.keyword = ''
  pagination.currentPage = 1
}

function handleView(row) {
  currentRecord.value = row
  detailDialogVisible.value = true
}

function handleCancel(row) {
  ElMessageBox.confirm('确定要取消该预约吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    const index = reservations.value.findIndex(r => r.id === row.id)
    if (index > -1) {
      reservations.value[index].status = 'rejected'
      setReservations(reservations.value)
      ElMessage.success('取消成功')
    }
  }).catch(() => {})
}

function handleDelete(row) {
  ElMessageBox.confirm('确定要删除该预约记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    const index = reservations.value.findIndex(r => r.id === row.id)
    if (index > -1) {
      reservations.value.splice(index, 1)
      setReservations(reservations.value)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

function handleSizeChange(val) {
  pagination.pageSize = val
}

function handleCurrentChange(val) {
  pagination.currentPage = val
}

onMounted(() => {
  initDefaultData()
  meetingRooms.value = getMeetingRooms()
  reservations.value = getReservations()
})
</script>

<style scoped>
.records-container {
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

.filter-section {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.pagination-section {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.text-muted {
  color: #909399;
}
</style>