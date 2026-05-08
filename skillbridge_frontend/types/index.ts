// types/index.ts — Types TypeScript globaux

// ─── AUTH ──────────────────────────────────────────────────────
export interface AuthTokens {
  access:  string
  refresh: string
}

export interface LoginPayload {
  email:    string
  password: string
}

export interface RegisterPayload {
  email:      string
  first_name: string
  last_name:  string
  role:       'client' | 'freelance'
  password:   string
  password2:  string
}

// ─── USER ──────────────────────────────────────────────────────
export type UserRole = 'client' | 'freelance'

export interface User {
  id:                number
  email:             string
  first_name:        string
  last_name:         string
  role:              UserRole
  is_verified:       boolean
  date_joined:       string
  freelance_profile?: FreelanceProfile
  client_profile?:   ClientProfile
}

// ─── PROFILES ──────────────────────────────────────────────────
export interface Skill {
  id:       number
  name:     string
  category: string
  icon:     string
}

export interface FreelanceProfile {
  id:              number
  full_name:       string
  email:           string
  title:           string
  bio:             string
  avatar:          string | null
  city:            string
  country:         string
  skills:          Skill[]
  hourly_rate:     string
  availability:    boolean
  total_jobs_done: number
  average_rating:  string
  portfolio_url:   string
  linkedin_url:    string
  github_url:      string
  created_at:      string
}

export interface ClientProfile {
  id:                number
  full_name:         string
  email:             string
  company:           string
  avatar:            string | null
  description:       string
  website:           string
  city:              string
  total_spent:       string
  total_jobs_posted: number
  created_at:        string
}

// ─── JOBS ──────────────────────────────────────────────────────
export type JobStatus   = 'draft' | 'open' | 'in_progress' | 'completed' | 'cancelled'
export type JobType     = 'fixed' | 'hourly' | 'monthly'
export type JobLevel    = 'beginner' | 'intermediate' | 'expert'
export type JobCategory = 'dev' | 'design' | 'mobile' | 'data' | 'marketing' | 'redaction' | 'autre'

export interface Job {
  id:                number
  title:             string
  description:       string
  category:          JobCategory
  job_type:          JobType
  level:             JobLevel
  budget_min:        string
  budget_max:        string | null
  budget_display:    string
  skills_required:   Skill[]
  status:            JobStatus
  is_urgent:         boolean
  deadline:          string | null
  duration_days:     number | null
  client_name:       string
  application_count: number
  created_at:        string
}

export interface CreateJobPayload {
  title:         string
  description:   string
  category:      JobCategory
  job_type:      JobType
  level:         JobLevel
  budget_min:    number
  budget_max?:   number
  deadline?:     string
  duration_days?: number
  is_urgent:     boolean
  skill_ids:     number[]
}

// ─── APPLICATIONS ──────────────────────────────────────────────
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export interface Application {
  id:              number
  job:             number
  job_title:       string
  freelance:       number
  freelance_name:  string
  freelance_rating: string
  cover_letter:    string
  proposed_rate:   string
  estimated_days:  number
  status:          ApplicationStatus
  created_at:      string
}

export interface CreateApplicationPayload {
  job:            number
  cover_letter:   string
  proposed_rate:  number
  estimated_days: number
}

// ─── REVIEWS ───────────────────────────────────────────────────
export interface Review {
  id:                    number
  job:                   number
  job_title:             string
  client:                number
  client_name:           string
  freelance:             number
  rating:                number
  comment:               string
  rating_quality:        number
  rating_communication:  number
  rating_deadlines:      number
  created_at:            string
}

// ─── PAYMENTS ──────────────────────────────────────────────────
export type PaymentStatus = 'pending' | 'held' | 'released' | 'refunded' | 'disputed'
export type PaymentMethod = 'flouci' | 'virement' | 'carte'

export interface Payment {
  id:               number
  reference:        string
  job:              number
  job_title:        string
  client:           number
  client_name:      string
  freelance:        number
  freelance_name:   string
  amount:           string
  platform_fee:     string
  freelance_amount: string
  method:           PaymentMethod
  status:           PaymentStatus
  paid_at:          string | null
  released_at:      string | null
  created_at:       string
}

// ─── API PAGINATION ────────────────────────────────────────────
export interface PaginatedResponse<T> {
  count:    number
  next:     string | null
  previous: string | null
  results:  T[]
}

// ─── PLATFORM STATS ────────────────────────────────────────────
export interface PlatformStats {
  total_freelances: number
  total_clients:    number
  total_jobs:       number
  total_completed:  number
}

// ─── CHAT ──────────────────────────────────────────────────────
export interface ChatMessage {
  type:        'text' | 'system' | 'file'
  sender_id:   number
  sender_name: string
  content:     string
  room_id:     string
  created_at:  string
}

// ─── FILTERS ───────────────────────────────────────────────────
export interface FreelanceFilters {
  search?:       string
  skills?:       string
  city?:         string
  max_rate?:     number
  min_rating?:   number
  availability?: boolean
  ordering?:     string
  page?:         number
}

export interface JobFilters {
  search?:    string
  category?:  JobCategory
  status?:    JobStatus
  job_type?:  JobType
  level?:     JobLevel
  is_urgent?: boolean
  min_budget?: number
  max_budget?: number
  ordering?:  string
  page?:      number
}