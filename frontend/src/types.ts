export interface User {
  id: string;
  email: string;
  full_name: string;
  student_id: string | null;
  role: string;
}

export interface Course {
  code: string;
  name: string;
  credits: number;
}

export interface RequirementProgress {
  required: number;
  completed: number;
  remaining: number;
  completed_courses: Course[];
  missing_courses: Course[];
}

export interface ProgramProgress {
  program_name: string;
  summary: {
    total_required: number;
    total_completed: number;
    remaining_credits: number;
    progress_percent: number;
  };
  requirements: Record<string, RequirementProgress>;
}

export interface ProgressResponse {
  student: string;
  student_id: string | null;
  major: ProgramProgress;
  minor: ProgramProgress;
}
