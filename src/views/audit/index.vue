<template>
  <div class="audit-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="card-title">预约审核</span>
          <el-tabs v-model="activeTab" type="card" @tab-change="handleTabChange">
            <el-tab-pane label="待审核" name="pending">
              <template #label>
                <span>待审核</span>
                <el-tag v-if="pendingCount > 0" type="danger" size="small" :effect="false">
                  {{ pendingCount }}
                </el-tag>
              </template>
            </el-tab-pane>
            <el-tab-pane label="已通过" name="approved" />
            <el-tab-pane label="已拒绝" name="rejected" />
            <el-tab-pane label="全部" name="all" />
          </el-tabs>
        </div>
      </template>

      <div class="filter-section" v-if="activeTab === 'all'">
        <el-form :inline="true" :model="filterForm">
          <el-form-item label="会议室">
            <el-select v-model="filterForm.meetingRoomId" placeholder="全部会议室" clearable style="width: 150px">
              <el-option v-for="room in meetingRooms" :key="room.id" :label="room.name" :value="room.id" />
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
        <el-table-column prop="organizerName" label="申请人" width="100" />
        <el-table-column label="审核状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)" size="small">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="auditTime" label="审核时间" width="180">
          <template #default="scope">
            <span v-if="scope.row.auditTime">{{ formatDateTime(scope.row.auditTime) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" align="center">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="handleView(scope.row)">
              详情
            </el-button>
            <template v-if="scope.row.status === 'pending'">
              <el-button type="success" link size="small" @click="handleApprove(scope.row)">
                通过
              </el-button>
              <el-button type="danger" link size="small" @click="handleReject(scope.row)">
                拒绝
              </el-button>
            </template>
            <template v-else>
              <el-button type="info" link size="small" disabled>已审核</el-button>
            </template>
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
        <el-descriptions-item label="申请人">{{ currentRecord.organizerName }}</el-descriptions-item>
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
        <el-descriptions-item label="申请时间" :span="2">
          {{ formatDateTime(currentRecord.createdAt) }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentRecord.auditTime" label="审核时间" :span="2">
          {{ formatDateTime(currentRecord.auditTime) }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentRecord.auditRemark" label="审核备注" :span="2">
          {{ currentRecord.auditRemark }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <el-dialog v-model="rejectDialogVisible" title="拒绝原因" width="500px">
      <el-form :model="rejectForm" label-width="80px">
        <el-form-item label="拒绝原因">
          <el-input
            v-model="rejectForm.remark"
            type="textarea"
            :rows="4"
            placeholder="请输入拒绝原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectDialogVisible = false">取消</el-button>
        <el-button type="danger" @click="confirmReject">确认拒绝</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import { getMeetingRooms, getReservations, setReservations, initDefaultData } from '@/utils/storage'

const meetingRooms = ref([])
const reservations = ref([])
const activeTab = ref('pending')
const detailDialogVisible = ref(false)
const rejectDialogVisible = ref(false)
const currentRecord = ref(null)

const rejectForm = reactive({
  remark: ''
})

const filterForm = reactive({
  meetingRoomId: null,
  dateRange: null
})

const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

const pendingCount = computed(() => {
  return reservations.value.filter(r => r.status === 'pending').length
})

const filteredRecords = computed(() => {
  let records = [...reservations.value]
  
  if (activeTab.value !== 'all') {
    records = records.filter(r => r.status === activeTab.value)
  } else {
    if (filterForm.meetingRoomId) {
      records = records.filter(r => r.meetingRoomId === filterForm.meetingRoomId)
    }
    
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      const [startDate, endDate] = filterForm.dateRange
      records = records.filter(r => r.date >= startDate && r.date <= endDate)
    }
  }
  
  records.sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1
    if (a.status !== 'pending' && b.status === 'pending') return 1
    return new Date(b.createdAt) - new Date(a.createdAt)
  })
  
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

function handleTabChange() {
  pagination.currentPage = 1
}

function handleSearch() {
  pagination.currentPage = 1
}

function handleReset() {
  filterForm.meetingRoomId = null
  filterForm.dateRange = null
  pagination.currentPage = 1
}

function handleView(row) {
  currentRecord.value = row
  detailDialogVisible.value = true
}

function handleApprove(row) {
  ElMessageBox.confirm('确定要通过该预约吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'success'
  }).then(() => {
    const index = reservations.value.findIndex(r => r.id === row.id)
    if (index > -1) {
      reservations.value[index].status = 'approved'
      reservations.value[index].auditTime = new Date().toISOString()
      reservations.value[index].auditRemark = '审核通过'
      setReservations(reservations.value)
      ElMessage.success('审核通过')
    }
  }).catch(() => {})
}

function handleReject(row) {
  currentRecord.value = row
  rejectForm.remark = ''
  rejectDialogVisible.value = true
}

function confirmReject() {
  if (!rejectForm.remark.trim()) {
    ElMessage.warning('请输入拒绝原因')
    return
  }
  
  const index = reservations.value.findIndex(r => r.id === currentRecord.value.id)
  if (index > -1) {
    reservations.value[index].status = 'rejected'
    reservations.value[index].auditTime = new Date().toISOString()
    reservations.value[index].auditRemark = rejectForm.remark
    setReservations(reservations.value)
    ElMessage.success('已拒绝')
  }
  
  rejectDialogVisible.value = false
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
.audit-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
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