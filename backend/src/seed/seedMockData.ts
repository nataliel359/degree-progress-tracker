import { Collection } from "mongodb";

import { closeDatabase, connectToDatabase } from "../db";
import {
  CourseDocument,
  DegreeProgramDocument,
  DegreeRequirementDocument,
  MongoId,
  StudentCompletedCourseDocument,
  UserDocument,
} from "../models";
import { completedCourseCodes, mockCourses, mockPrograms } from "./mockData";

async function findSeedUser(users: Collection<UserDocument>): Promise<UserDocument> {
  const requestedEmail = process.env.SEED_USER_EMAIL?.trim();
  if (requestedEmail) {
    const user = await users.findOne({
      email: new RegExp(`^${escapeRegex(requestedEmail)}$`, "i"),
    });
    if (!user) {
      throw new Error("No existing user matches SEED_USER_EMAIL");
    }
    return user;
  }

  const count = await users.countDocuments();
  if (count !== 1) {
    throw new Error(
      `Expected exactly one existing user, found ${count}. Set SEED_USER_EMAIL to select the user.`,
    );
  }
  const user = await users.findOne({});
  if (!user) {
    throw new Error("The existing user could not be loaded");
  }
  return user;
}

async function seed(): Promise<void> {
  const database = await connectToDatabase();
  const users = database.collection<UserDocument>("users");
  const user = await findSeedUser(users);
  const courses = database.collection<CourseDocument>("courses");
  const programs = database.collection<DegreeProgramDocument>("degree_programs");
  const requirements = database.collection<DegreeRequirementDocument>("degree_requirements");
  const completed = database.collection<StudentCompletedCourseDocument>(
    "student_completed_courses",
  );
  const programIds = new Map<string, string>();

  for (const course of mockCourses) {
    await courses.updateOne(
      { code: course.code },
      {
        $set: {
          course_id: course.code,
          ...course,
          updated_at: new Date(),
        },
        $setOnInsert: { created_at: new Date() },
      },
      { upsert: true },
    );
    const storedCourse = await courses.findOne({ code: course.code });
    if (!storedCourse) {
      throw new Error(`Could not load seeded course ${course.code}`);
    }
  }

  for (const program of mockPrograms) {
    const programId = program.type === "major" ? "computer-science-major" : "business-minor";
    await programs.updateOne(
      { name: program.name },
      {
        $set: {
          program_id: programId,
          name: program.name,
          type: program.type,
          description: program.description,
          required_credits: program.requiredCredits,
          updated_at: new Date(),
        },
        $setOnInsert: { created_at: new Date() },
      },
      { upsert: true },
    );
    const storedProgram = await programs.findOne({ name: program.name });
    if (!storedProgram) {
      throw new Error(`Could not load seeded degree program ${program.name}`);
    }
    programIds.set(program.name, programId);

    for (const requirement of program.requirements) {
      const requirementId = `${requirement.category}:${requirement.course.code}`;
      await requirements.updateOne(
        {
          program_id: programId,
          requirement_id: requirementId,
          course_code: requirement.course.code,
          category: requirement.category,
        },
        {
          $set: {
            program_id: programId,
            requirement_id: requirementId,
            course_code: requirement.course.code,
            category: requirement.category,
          },
          $setOnInsert: { created_at: new Date() },
        },
        { upsert: true },
      );
    }
  }

  const linkedProgramIds = mockPrograms.map((program) => {
    const id = programIds.get(program.name);
    if (!id) throw new Error(`Missing degree program reference for ${program.name}`);
    return id;
  });
  await users.updateOne(
    { _id: user._id },
    { $addToSet: { degree_program_ids: { $each: linkedProgramIds } } },
  );

  for (const code of completedCourseCodes) {
    await completed.updateOne(
      { user_id: user._id, course_code: code },
      {
        $set: {
          user_id: user._id,
          course_id: code,
          course_code: code,
        },
        $setOnInsert: {
          completed_at: new Date(),
        },
      },
      { upsert: true },
    );
  }

  console.log(
    `Seeded ${mockCourses.length} courses, ${mockPrograms.length} degree programs, ` +
      `${mockPrograms.reduce((total, program) => total + program.requirements.length, 0)} requirements, ` +
      `and ${completedCourseCodes.length} completed courses for the selected user.`,
  );
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

seed()
  .catch((error: unknown) => {
    console.error("Mock data seeding failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
