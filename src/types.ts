export type AppSection =
  | 'overview'
  | 'curricula'
  | 'live'
  | 'courses'
  | 'auth'
  | 'dashboard'
  | 'students'
  | 'attendance'
  | 'payments'
  | 'exams'
  | 'parents';

export type UserRole = 'student' | 'teacher' | 'parent' | 'admin';

export interface AuthUser {
  id: number;
  full_name: string;
  identifier: string;
  role: UserRole;
  linked_student_id: number | null;
  linked_parent_phone: string;
  linked_instructor_name: string;
  specialty: string;
  created_at: string;
}

export interface AuthStatus {
  configured: boolean;
  envManaged: boolean;
  authenticated: boolean;
  role: UserRole | null;
  user: AuthUser | null;
}

export type TrackType = 'academy' | 'school_ict' | 'baccalaureate' | 'free_intro';

export interface Course {
  id: number;
  title: string;
  category: string;
  level: string;
  instructor: string;
  price_egp: number;
  sessions_total: number;
  schedule_text: string;
  image_url: string;
  rating: number;
  description: string;
  track_type: TrackType;
  language_track: string;
  is_free: number;
  is_active: number;
  enrolled_count: number;
  sessions_completed: number;
  attendance_rate: number;
  present_marks: number;
  total_marks: number;
  avg_exam_pct: number;
  total_collected_egp: number;
  composite_score: number;
}

export interface StudentRank {
  id: number;
  name: string;
  age_group: string;
  primary_course: string;
  avg_exam_pct: number;
  attendance_rate: number;
  avg_evaluation: number;
  smart_score: number;
  exams_taken: number;
}

export interface TopExamScorer {
  result_id: number;
  student_id: number;
  student_name: string;
  course_title: string;
  exam_title: string;
  exam_date: string;
  score: number;
  max_score: number;
  percentage: number;
  evaluation_rating: number;
  teacher_feedback: string;
}

export interface SessionItem {
  id: number;
  course_id: number;
  course_title: string;
  instructor?: string;
  session_number: number;
  title: string;
  session_date: string;
  start_time: string;
  end_time: string;
  room_or_link: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  is_live?: number;
  live_status?: 'live_now' | 'upcoming' | 'ended';
  live_url?: string;
}

export interface LiveSessionItem extends SessionItem {
  track_type: TrackType;
  language_track: string;
  is_free: number;
  attendees_count: number;
}

export interface HighlightsData {
  summary: {
    active_courses: number;
    active_students: number;
    total_sessions: number;
    total_exams: number;
  };
  bestCourse: Course | null;
  highestAttendanceCourse: Course | null;
  smartestStudent: StudentRank | null;
  studentLeaderboard: StudentRank[];
  topExamScorers: TopExamScorer[];
  courses: Course[];
  upcomingSessions: SessionItem[];
  liveSessions: LiveSessionItem[];
}

export interface EnrollmentItem {
  id: number;
  student_id: number;
  course_id: number;
  agreed_price: number;
  enrolled_at: string;
  status: string;
  student_name: string;
  course_title: string;
}

export interface StudentItem {
  id: number;
  name: string;
  phone: string;
  age_group: string;
  parent_name: string;
  parent_phone: string;
  parent_code: string;
  join_date: string;
  status: string;
  notes: string;
  enrollments: EnrollmentItem[];
  total_agreed: number;
  total_paid: number;
  balance_due: number;
}

export interface AttendanceRecord {
  id: number;
  session_id: number;
  student_id: number;
  status: 'present' | 'late' | 'absent';
  check_in_time: string;
  check_out_time: string;
  note: string;
  student_name: string;
  course_id: number;
  session_title: string;
  session_date: string;
}

export interface PaymentItem {
  id: number;
  student_id: number;
  course_id: number;
  amount_egp: number;
  payment_method: 'cash' | 'vodafone_cash' | 'instapay' | 'bank_transfer';
  receipt_no: string;
  payment_date: string;
  notes: string;
  student_name: string;
  course_title: string;
}

export interface ExamItem {
  id: number;
  course_id: number;
  course_title: string;
  title: string;
  exam_date: string;
  max_score: number;
  passing_score: number;
}

export interface ExamResultItem {
  id: number;
  exam_id: number;
  student_id: number;
  score: number;
  evaluation_rating: number;
  teacher_feedback: string;
  evaluated_at: string;
  student_name: string;
  exam_title: string;
  max_score: number;
  passing_score: number;
  course_id: number;
  course_title: string;
}

export interface AdminWorkspaceData {
  highlights: HighlightsData;
  courses: Course[];
  students: StudentItem[];
  enrollments: EnrollmentItem[];
  sessions: SessionItem[];
  attendance: AttendanceRecord[];
  payments: PaymentItem[];
  exams: ExamItem[];
  examResults: ExamResultItem[];
  accounts: AuthUser[];
  financeSummary: {
    totalRevenue: number;
    totalExpected: number;
    totalPending: number;
  };
}

export interface StudentDashboardData {
  user: AuthUser;
  report: ParentReport | null;
  courses: Course[];
  liveSessions: LiveSessionItem[];
}

export interface TeacherDashboardData {
  user: AuthUser | null;
  courses: Course[];
  students: StudentItem[];
  enrollments: EnrollmentItem[];
  sessions: SessionItem[];
  attendance: AttendanceRecord[];
  exams: ExamItem[];
  examResults: ExamResultItem[];
  studentLeaderboard: StudentRank[];
  liveSessions: LiveSessionItem[];
}

export interface ParentDashboardData {
  user: AuthUser;
  reports: ParentReport[];
  liveSessions: LiveSessionItem[];
}

export interface ParentReport {
  student: {
    id: number;
    name: string;
    age_group: string;
    parent_name: string;
    parent_phone: string;
    parent_code: string;
    join_date: string;
    status: string;
    notes: string;
  };
  enrollments: Array<{
    id: number;
    course_id: number;
    agreed_price: number;
    enrolled_at: string;
    status: string;
    course_title: string;
    instructor: string;
    schedule_text: string;
    sessions_total: number;
  }>;
  payments: Array<{
    id: number;
    course_id: number;
    course_title: string;
    amount_egp: number;
    payment_method: string;
    receipt_no: string;
    payment_date: string;
    notes: string;
  }>;
  financials: {
    total_agreed: number;
    total_paid: number;
    remaining: number;
  };
  attendance: {
    records: Array<{
      id: number;
      status: 'present' | 'late' | 'absent';
      check_in_time: string;
      check_out_time: string;
      note: string;
      session_number: number;
      session_title: string;
      session_date: string;
      start_time: string;
      end_time: string;
      course_title: string;
    }>;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    attendanceRate: number;
  };
  examResults: Array<{
    id: number;
    score: number;
    evaluation_rating: number;
    teacher_feedback: string;
    evaluated_at: string;
    exam_title: string;
    exam_date: string;
    max_score: number;
    passing_score: number;
    course_title: string;
  }>;
  upcomingSessions: Array<{
    id: number;
    session_number: number;
    title: string;
    session_date: string;
    start_time: string;
    end_time: string;
    room_or_link: string;
    course_title: string;
  }>;
}
