// mirrors the backend dtos, keep field names in sync

export type Priority = 'LOW' | 'NORMAL' | 'HIGH'
export type TaskSource = 'TEXT' | 'VOICE'

export interface UserDto {
  id: number
  email: string
  name: string | null
  timezone: string
}

export interface AuthResponse {
  token: string
  user: UserDto
}

export interface ListDto {
  id: number
  name: string
  color: string
  icon: string | null
  position: number
  inbox: boolean
  openCount: number
}

export interface TaskDto {
  id: number
  title: string
  notes: string | null
  listId: number
  dueDate: string | null // YYYY-MM-DD in the users timezone
  startAt: string | null // ISO instant
  durationMin: number | null
  priority: Priority
  completedAt: string | null
  source: TaskSource
  createdAt: string
}

export interface TodayDto {
  date: string
  overdue: TaskDto[]
  timed: TaskDto[]
  untimed: TaskDto[]
  doneToday: number
  totalToday: number
}

export interface TaskRequest {
  title: string
  notes?: string | null
  listId?: number
  dueDate?: string | null
  startAt?: string | null
  durationMin?: number | null
  priority?: Priority
}

export type TaskPatch = Partial<TaskRequest>

export interface ListRequest {
  name?: string
  color?: string
  icon?: string | null
  position?: number
}
