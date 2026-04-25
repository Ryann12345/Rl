const STORAGE_KEYS = {
  MEETING_ROOMS: 'meeting_rooms',
  RESERVATIONS: 'reservations',
  FACE_RECORDS: 'face_records',
  USERS: 'users'
}

const defaultMeetingRooms = [
  {
    id: 1,
    name: '第一会议室',
    capacity: 10,
    equipment: ['投影仪', '白板', '视频会议系统'],
    floor: '3楼',
    status: 'available',
    description: '小型会议室，适合部门内部讨论'
  },
  {
    id: 2,
    name: '第二会议室',
    capacity: 20,
    equipment: ['投影仪', '白板', '音响系统', '视频会议系统'],
    floor: '3楼',
    status: 'available',
    description: '中型会议室，适合跨部门会议'
  },
  {
    id: 3,
    name: '第三会议室',
    capacity: 50,
    equipment: ['投影仪', '电子白板', '音响系统', '视频会议系统', '录音设备'],
    floor: '5楼',
    status: 'available',
    description: '大型会议室，适合全员大会、培训讲座'
  },
  {
    id: 4,
    name: '贵宾接待室',
    capacity: 8,
    equipment: ['投影仪', '视频会议系统'],
    floor: '2楼',
    status: 'available',
    description: 'VIP接待室，用于重要客户接待'
  },
  {
    id: 5,
    name: '多功能厅',
    capacity: 100,
    equipment: ['大型投影仪', '专业音响系统', '灯光系统', '视频会议系统', '直播设备'],
    floor: '6楼',
    status: 'available',
    description: '多功能厅，适合大型会议、年会、发布会'
  }
]

const defaultUsers = [
  {
    id: 1,
    name: '张三',
    department: '技术部',
    position: '工程师',
    phone: '13800138001',
    faceStatus: 'registered'
  },
  {
    id: 2,
    name: '李四',
    department: '市场部',
    position: '经理',
    phone: '13800138002',
    faceStatus: 'registered'
  },
  {
    id: 3,
    name: '王五',
    department: '人事部',
    position: '主管',
    phone: '13800138003',
    faceStatus: 'unregistered'
  },
  {
    id: 4,
    name: '赵六',
    department: '财务部',
    position: '会计',
    phone: '13800138004',
    faceStatus: 'unregistered'
  }
]

function getDefaultReservations() {
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  
  const formatDate = (date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }

  return [
    {
      id: 1,
      meetingRoomId: 1,
      meetingRoomName: '第一会议室',
      theme: '技术方案讨论',
      date: formatDate(today),
      startTime: '09:00',
      endTime: '10:00',
      organizerId: 1,
      organizerName: '张三',
      participants: ['张三', '李四', '王五'],
      description: '讨论新项目的技术实施方案',
      status: 'approved',
      checkinStatus: 'checked',
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      meetingRoomId: 2,
      meetingRoomName: '第二会议室',
      theme: '市场推广会议',
      date: formatDate(today),
      startTime: '10:30',
      endTime: '12:00',
      organizerId: 2,
      organizerName: '李四',
      participants: ['李四', '张三'],
      description: '讨论Q2市场推广计划',
      status: 'approved',
      checkinStatus: 'unchecked',
      createdAt: new Date().toISOString()
    },
    {
      id: 3,
      meetingRoomId: 3,
      meetingRoomName: '第三会议室',
      theme: '新员工培训',
      date: formatDate(tomorrow),
      startTime: '14:00',
      endTime: '17:00',
      organizerId: 3,
      organizerName: '王五',
      participants: ['王五', '赵六'],
      description: '新员工入职培训会议',
      status: 'pending',
      checkinStatus: 'unchecked',
      createdAt: new Date().toISOString()
    },
    {
      id: 4,
      meetingRoomId: 1,
      meetingRoomName: '第一会议室',
      theme: '代码审查',
      date: formatDate(today),
      startTime: '14:00',
      endTime: '15:30',
      organizerId: 1,
      organizerName: '张三',
      participants: ['张三', '李四'],
      description: '审查新功能代码',
      status: 'approved',
      checkinStatus: 'unchecked',
      createdAt: new Date().toISOString()
    }
  ]
}

export function initDefaultData() {
  if (!localStorage.getItem(STORAGE_KEYS.MEETING_ROOMS)) {
    localStorage.setItem(STORAGE_KEYS.MEETING_ROOMS, JSON.stringify(defaultMeetingRooms))
  }
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(defaultUsers))
  }
  if (!localStorage.getItem(STORAGE_KEYS.RESERVATIONS)) {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(getDefaultReservations()))
  }
  if (!localStorage.getItem(STORAGE_KEYS.FACE_RECORDS)) {
    localStorage.setItem(STORAGE_KEYS.FACE_RECORDS, JSON.stringify([]))
  }
}

export function getMeetingRooms() {
  const data = localStorage.getItem(STORAGE_KEYS.MEETING_ROOMS)
  return data ? JSON.parse(data) : []
}

export function setMeetingRooms(rooms) {
  localStorage.setItem(STORAGE_KEYS.MEETING_ROOMS, JSON.stringify(rooms))
}

export function getReservations() {
  const data = localStorage.getItem(STORAGE_KEYS.RESERVATIONS)
  return data ? JSON.parse(data) : []
}

export function setReservations(reservations) {
  localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations))
}

export function getUsers() {
  const data = localStorage.getItem(STORAGE_KEYS.USERS)
  return data ? JSON.parse(data) : []
}

export function setUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
}

export function getFaceRecords() {
  const data = localStorage.getItem(STORAGE_KEYS.FACE_RECORDS)
  return data ? JSON.parse(data) : []
}

export function setFaceRecords(records) {
  localStorage.setItem(STORAGE_KEYS.FACE_RECORDS, JSON.stringify(records))
}
