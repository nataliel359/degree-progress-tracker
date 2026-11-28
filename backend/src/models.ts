import { Document, ObjectId } from "mongodb";

export type MongoId = ObjectId | string;

export interface UserDocument extends Document {
  _id: MongoId;
  email: string;
  full_name?: string;
  fullName?: string;
  student_id?: string | null;
  studentId?: string | null;
  role?: string;
  hashed_password?: string;
  hashedPassword?: string;
  password_hash?: string;
  passwordHash?: string;
  password?: string;
  degree_program_ids?: Array<MongoId | string>;
  degreeProgramIds?: MongoId[];
}

export interface CourseDocument extends Document {
  _id: MongoId;
  course_id: string;
  code: string;
  name: string;
  credits: number;
}

export interface DegreeProgramDocument extends Document {
  _id: MongoId;
  program_id: string;
  name: string;
  type: "major" | "minor";
  description: string;
  required_credits: Record<string, number>;
}

export interface DegreeRequirementDocument extends Document {
  _id: MongoId;
  program_id: string;
  requirement_id: string;
  course_code: string;
  category: string;
}

export interface StudentCompletedCourseDocument extends Document {
  _id: MongoId;
  user_id: MongoId;
  course_id: string;
  course_code: string;
}

export interface PasswordResetTokenDocument extends Document {
  _id: MongoId;
  user_id: MongoId;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
  used_at?: Date;
  revoked_at?: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  full_name: string;
  student_id: string | null;
  role: string;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: String(user._id),
    email: user.email,
    full_name: user.full_name ?? user.fullName ?? "",
    student_id: user.student_id ?? user.studentId ?? null,
    role: user.role ?? "student",
  };
}
