// services/index.ts
import api from '@/lib/api'
import type {
  AuthTokens, LoginPayload, RegisterPayload,
  User, FreelanceProfile, Skill,
  Job, CreateJobPayload, PaginatedResponse,
  Application, CreateApplicationPayload,
  Review, Payment, PlatformStats,
  FreelanceFilters, JobFilters,
} from '@/types'

export const authService = {
  login: (payload: LoginPayload) =>
    api.post<AuthTokens>('/api/auth/login/', payload).then(r => r.data),

  register: (payload: RegisterPayload) =>
    api.post<{ message: string; user: User }>('/api/users/register/', payload).then(r => r.data),

  refresh: (refresh: string) =>
    api.post<{ access: string }>('/api/auth/refresh/', { refresh }).then(r => r.data),

  logout: (refresh: string) =>
    api.post('/api/auth/logout/', { refresh }),
}

export const userService = {
  me: () =>
    api.get<User>('/api/users/me/').then(r => r.data),

  updateMe: (data: Partial<User>) =>
    api.patch<User>('/api/users/me/', data).then(r => r.data),

  getStats: () =>
    api.get<PlatformStats>('/api/users/stats/').then(r => r.data),

  getSkills: () =>
    api.get<Skill[]>('/api/users/skills/').then(r => r.data),
}

export const freelanceService = {
  getAll: (filters?: FreelanceFilters) =>
    api.get<PaginatedResponse<FreelanceProfile>>('/api/users/freelances/', { params: filters })
       .then(r => r.data),

  getById: (id: number) =>
    api.get<FreelanceProfile>(`/api/users/freelances/${id}/`).then(r => r.data),

  updateProfile: (id: number, data: Partial<FreelanceProfile>) =>
    api.patch<FreelanceProfile>(`/api/users/freelances/${id}/`, data).then(r => r.data),
}

export const jobService = {
  getAll: (filters?: JobFilters) =>
    api.get<PaginatedResponse<Job>>('/api/jobs/', { params: filters }).then(r => r.data),

  getById: (id: number) =>
    api.get<Job>(`/api/jobs/${id}/`).then(r => r.data),

  create: (payload: CreateJobPayload) =>
    api.post<Job>('/api/jobs/', payload).then(r => r.data),

  update: (id: number, payload: Partial<CreateJobPayload>) =>
    api.patch<Job>(`/api/jobs/${id}/`, payload).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/api/jobs/${id}/`),

  close: (id: number) =>
    api.post(`/api/jobs/${id}/close/`).then(r => r.data),

  getMyJobs: () =>
    api.get<PaginatedResponse<Job>>('/api/jobs/my-jobs/').then(r => r.data),
}

export const applicationService = {
  apply: (payload: CreateApplicationPayload) =>
    api.post<Application>('/api/applications/', payload).then(r => r.data),

  getMine: () =>
    api.get<PaginatedResponse<Application>>('/api/applications/mine/').then(r => r.data),

  getForJob: (jobId: number) =>
    api.get<PaginatedResponse<Application>>(`/api/applications/job/${jobId}/`).then(r => r.data),

  accept: (id: number) =>
    api.post(`/api/applications/${id}/accept/`).then(r => r.data),

  withdraw: (id: number) =>
    api.post(`/api/applications/${id}/withdraw/`).then(r => r.data),
}

export const reviewService = {
  create: (payload: {
    job: number
    comment: string
    rating_quality: number
    rating_communication: number
    rating_deadlines: number
  }) =>
    api.post<Review>('/api/reviews/', payload).then(r => r.data),

  getForFreelance: (freelanceId: number) =>
    api.get<PaginatedResponse<Review>>(`/api/reviews/freelance/${freelanceId}/`).then(r => r.data),
}

export const paymentService = {
  create: (payload: { job: number; amount: number; method: string }) =>
    api.post<Payment>('/api/payments/', payload).then(r => r.data),

  getMine: () =>
    api.get<PaginatedResponse<Payment>>('/api/payments/mine/').then(r => r.data),

  release: (id: number) =>
    api.post(`/api/payments/${id}/release/`).then(r => r.data),
}
