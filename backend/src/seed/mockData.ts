export interface MockCourse {
  code: string;
  name: string;
  credits: number;
}

export interface MockRequirement {
  course: MockCourse;
  category: string;
}

export interface MockProgram {
  name: string;
  type: "major" | "minor";
  description: string;
  requiredCredits: Record<string, number>;
  requirements: MockRequirement[];
}

function courses(
  category: string,
  items: Array<[code: string, name: string, credits: number]>,
): MockRequirement[] {
  return items.map(([code, name, credits]) => ({
    category,
    course: { code, name, credits },
  }));
}

const majorRequirements = [
  ...courses("required", [
    ["LE/EECS 1001", "Research Directions in Computing", 1],
    ["LE/EECS 1015", "Introduction to Computer Science and Programming", 3],
    ["LE/EECS 1019", "Discrete Mathematics for Computer Science", 3],
    ["LE/EECS 1022", "Introduction to Object Oriented Programming", 3],
    ["LE/EECS 2001", "Introduction to the Theory of Computation", 3],
    ["LE/EECS 2021", "Computer Organization", 4],
    ["LE/EECS 2030", "Advanced Object Oriented Programming", 3],
    ["LE/EECS 2031", "Software Tools", 3],
    ["LE/EECS 2101", "Fundamentals of Data Structures", 3],
    ["LE/EECS 3101", "Design and Analysis of Algorithms", 3],
    ["LE/EECS 3311", "Software Design", 3],
    ["SC/MATH 1090", "Introduction to Logic for Computer Science", 3],
    ["SC/MATH 1013", "Applied Calculus I", 3],
    ["SC/MATH 1014", "Applied Calculus II", 3],
    ["SC/MATH 2030", "Elementary Probability", 3],
    ["LE/EECS 3000", "Professional Practice in Computing", 3],
    ["LE/EECS 3221", "Operating System Fundamentals", 3],
    ["LE/EECS 3401", "Introduction to AI and Logic Programming", 3],
    ["LE/EECS 4413", "Building E-Commerce Systems", 3],
    ["LE/EECS 4482", "Network Security and Forensics", 3],
    ["LE/EECS 4484", "Malware Analysis", 3],
    ["LE/EECS 4080", "Computer Science Project", 3],
    ["AP/ADMS 1000", "Introduction to Business", 3],
    ["AP/ADMS 1010", "Exploring the Functions of Business", 3],
    ["AP/ADMS 2541", "Introduction to Personal Finance", 3],
    ["AP/ADMS 2200", "Introductory Marketing", 3],
  ]),
  ...courses("gen_ed", [
    ["SC/PHYS 1411", "Physics Fundamentals I", 3],
    ["SC/PHYS 1412", "Physics Fundamentals II", 3],
    ["AP/ECON 1000", "Introduction to Microeconomics", 3],
    ["AP/PHIL 1100", "The Meaning of Life", 3],
    ["AP/ECON 1010", "Introduction to Macroeconomics", 3],
    ["FA/MUSI 1510", "The Musical Experience", 3],
  ]),
  ...courses("science_breadth", [
    ["SC/MATH 1025", "Applied Linear Algebra", 3],
    ["SC/MATH 1280", "Principles of Risk Management and Insurance", 3],
  ]),
  ...courses("electives", [
    ["LE/EECS 3214", "Computer Network Protocols and Applications", 3],
    ["LE/EECS 3481", "Applied Cryptography", 3],
    ["LE/EECS 3482", "Introduction to Computer Security", 3],
    ["LE/EECS 3404", "Applied Machine Learning", 3],
    ["AP/POLS 3190", "Public Administration", 6],
    ["AP/ADMS 2400", "Introduction to Organizational Behaviour", 3],
  ]),
];

const minorRequirements = [
  ...courses("required", [
    ["AP/ADMS 1000", "Introduction to Business", 3],
    ["AP/ADMS 1010", "Exploring the Functions of Business", 3],
    ["AP/ADMS 2541", "Introduction to Personal Finance", 3],
    ["AP/ADMS 2200", "Introductory Marketing", 3],
    ["AP/ADMS 2400", "Introduction to Organizational Behaviour", 3],
    ["AP/ADMS 1550", "Accounting for Non-Financial Managers", 3],
    ["AP/ADMS 3920", "New venture and Small Business Management", 3],
    ["AP/ADMS 2320", "Business Statistics", 3],
  ]),
  ...courses("electives", [
    ["AP/ADMS 3530", "Finance", 3],
    ["AP/ADMS 4370", "Data Analysis Systems", 3],
  ]),
];

export const mockPrograms: MockProgram[] = [
  {
    name: "Computer Science Major",
    type: "major",
    description: "Core requirements for BSC Honours degree",
    requiredCredits: {
      required: 77,
      gen_ed: 18,
      science_breadth: 6,
      electives: 19,
    },
    requirements: majorRequirements,
  },
  {
    name: "Business Minor",
    type: "minor",
    description: "Complementary business credential",
    requiredCredits: { required: 24, electives: 6 },
    requirements: minorRequirements,
  },
];

const courseByCode = new Map<string, MockCourse>();
for (const program of mockPrograms) {
  for (const requirement of program.requirements) {
    const existing = courseByCode.get(requirement.course.code);
    if (
      existing &&
      (existing.name !== requirement.course.name || existing.credits !== requirement.course.credits)
    ) {
      throw new Error(`Conflicting mock course definition: ${requirement.course.code}`);
    }
    courseByCode.set(requirement.course.code, requirement.course);
  }
}

export const mockCourses = [...courseByCode.values()];
export const completedCourseCodes = [...new Set(majorRequirements.map(({ course }) => course.code))];
