import { Router } from "express";

import { getDatabase } from "../db";
import {
  CourseDocument,
  DegreeProgramDocument,
  DegreeRequirementDocument,
  StudentCompletedCourseDocument,
} from "../models";
import { requireUser } from "../security";

const router = Router();

router.get("/progress", requireUser, async (request, response) => {
  const user = request.authenticatedUser;
  if (!user) {
    response.status(401).json({ detail: "Could not validate credentials" });
    return;
  }

  const programIds = user.degree_program_ids ?? user.degreeProgramIds ?? [];
  if (programIds.length === 0) {
    response.status(404).json({ detail: "No degree programs are linked to this user" });
    return;
  }

  const database = getDatabase();
  const programs = await database
    .collection<DegreeProgramDocument>("degree_programs")
    .find({ program_id: { $in: programIds.map(String) } })
    .toArray();
  const requirements = await database
    .collection<DegreeRequirementDocument>("degree_requirements")
    .find({ program_id: { $in: programs.map(({ program_id }) => program_id) } })
    .toArray();
  const completedRecords = await database
    .collection<StudentCompletedCourseDocument>("student_completed_courses")
    .find({ user_id: user._id })
    .toArray();

  const courseCodes = [...new Set(requirements.map(({ course_code }) => course_code))];
  const courses = await database
    .collection<CourseDocument>("courses")
    .find({ code: { $in: courseCodes } })
    .toArray();
  const coursesByCode = new Map(courses.map((course) => [course.code, course]));
  const completedCourseCodes = new Set(completedRecords.map(({ course_code }) => course_code));
  const programsByType = new Map(
    programs.map((program) => [program.type, program] as const),
  );

  const major =
    programs.find((program) => program.name === "Computer Science Major") ??
    programsByType.get("major") ??
    programs.find((program) => !/minor/i.test(program.name));
  const minor =
    programs.find((program) => program.name === "Business Minor") ??
    programsByType.get("minor") ??
    programs.find((program) => /minor/i.test(program.name));
  if (!major || !minor) {
    response.status(404).json({ detail: "Both a major and a minor must be linked to this user" });
    return;
  }

  response.json({
    student: user.full_name ?? user.fullName ?? "Student",
    student_id: user.student_id ?? user.studentId ?? null,
    major: buildProgramProgress(major, requirements, coursesByCode, completedCourseCodes),
    minor: buildProgramProgress(minor, requirements, coursesByCode, completedCourseCodes),
  });
});

function buildProgramProgress(
  program: DegreeProgramDocument,
  allRequirements: DegreeRequirementDocument[],
  coursesByCode: Map<string, CourseDocument>,
  completedCourseCodes: Set<string>,
) {
  const programRequirements = allRequirements.filter(
    (requirement) => requirement.program_id === program.program_id,
  );
  const requiredCredits = program.required_credits ?? {};
  const categories = Object.keys(requiredCredits);
  const uniqueCompletedCourses = new Map<string, CourseDocument>();

  const requirements: Record<
    string,
    {
      required: number;
      completed: number;
      remaining: number;
      completed_courses: ReturnType<typeof toCourseResponse>[];
      missing_courses: ReturnType<typeof toCourseResponse>[];
    }
  > = {};

  for (const category of categories) {
    const sectionRequirements = programRequirements.filter(
      (requirement) => requirement.category === category,
    );
    const sectionCourses = sectionRequirements
      .map((requirement) => coursesByCode.get(requirement.course_code))
      .filter((course): course is CourseDocument => Boolean(course));
    const completedCourses = sectionCourses.filter((course) => {
      const isCompleted = completedCourseCodes.has(course.code);
      if (isCompleted) uniqueCompletedCourses.set(course.code, course);
      return isCompleted;
    });
    const missingCourses = sectionCourses.filter(
      (course) => !completedCourseCodes.has(course.code),
    );
    const completedCredits = completedCourses.reduce((total, course) => total + course.credits, 0);

    requirements[category] = {
      required: requiredCredits[category],
      completed: completedCredits,
      remaining: Math.max(0, requiredCredits[category] - completedCredits),
      completed_courses: completedCourses.map(toCourseResponse),
      missing_courses: missingCourses.map(toCourseResponse),
    };
  }

  const totalRequired = Object.values(requiredCredits).reduce((total, credits) => total + credits, 0);
  const totalCompleted = [...uniqueCompletedCourses.values()].reduce(
    (total, course) => total + course.credits,
    0,
  );

  return {
    program_name: program.name,
    summary: {
      total_required: totalRequired,
      total_completed: totalCompleted,
      remaining_credits: Math.max(0, totalRequired - totalCompleted),
      progress_percent:
        totalRequired === 0 ? 0 : Math.round((totalCompleted / totalRequired) * 1000) / 10,
    },
    requirements,
  };
}

function toCourseResponse(course: CourseDocument) {
  return { code: course.code, name: course.name, credits: course.credits };
}

export default router;
