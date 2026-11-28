import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { getProgress } from "../api/client";
import { Course, ProgressResponse, ProgramProgress, RequirementProgress } from "../types";
import "../styles/Dashboard.css";

export default function Dashboard() {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        setData(await getProgress());
      } catch {
        setError("Could not load degree progress. Confirm the API is running and your sample data has been seeded.");
      }
    };

    void fetchProgress();
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (error) return <div className="loading">{error}</div>;
  if (!data) return <div className="loading">Loading...</div>;

  const overallRequired = data.major.summary.total_required + data.minor.summary.total_required;
  const overallCompleted = data.major.summary.total_completed + data.minor.summary.total_completed;
  const overallPercent =
    overallRequired === 0 ? 0 : Math.round((overallCompleted / overallRequired) * 100);

  return (
    <div className="dashboard">
      <header className="dashboard-topbar">
        <div className="dashboard-brand">
          <span className="dashboard-brand-mark">DP</span>
          <span className="dashboard-brand-copy">
            <strong>Degree Progress</strong>
            <span>STUDENT PORTAL</span>
          </span>
        </div>
        <button type="button" className="topbar-signout" onClick={handleLogout}>
          Sign out <span aria-hidden="true">↗</span>
        </button>
      </header>

      <StudentHero
        student={data.student}
        studentId={data.student_id}
        overallPercent={overallPercent}
        overallCompleted={overallCompleted}
        overallRequired={overallRequired}
      />

      <div className="main-content">
        <ProgramSection
          title={data.major.program_name}
          label="Honours major"
          data={data.major}
          onCompletedCourseClick={setSelectedCourse}
        />
        <ProgramSection
          title={data.minor.program_name}
          label="Complementary minor"
          data={data.minor}
          onCompletedCourseClick={setSelectedCourse}
        />
      </div>

      <aside className="sidebar">
        <div className="sidebar-card">
          <h3>Useful Links</h3>
          <p>Helpful academic resources</p>
          <div className="link-list">
            <a href="https://students.yorku.ca/myonlineservices" target="_blank" rel="noreferrer" className="small-badge">Online Services</a>
            <a href="https://students.yorku.ca/york-gpa-calculator" target="_blank" rel="noreferrer" className="small-badge">GPA Calculator</a>
            <a href="https://lassonde.yorku.ca/student-life/connect-with-an-academic-advisor" target="_blank" rel="noreferrer" className="small-badge">Connect with an Advisor</a>
            <a href="https://lassonde.yorku.ca/co-op/" target="_blank" rel="noreferrer" className="small-badge">Co-op Info</a>
            <a href="https://myacademicrecord.students.yorku.ca/program-change" target="_blank" rel="noreferrer" className="small-badge">Degree Change Request</a>
            <a href="https://students.yorku.ca/sfs/scholarships-awards-bursaries" target="_blank" rel="noreferrer" className="small-badge">Awards Search</a>
          </div>
        </div>
      </aside>

      {selectedCourse && (
        <CourseModal course={selectedCourse} onClose={() => setSelectedCourse(null)} />
      )}
    </div>
  );
}

interface StudentHeroProps {
  student: string;
  studentId: string | null;
  overallPercent: number;
  overallCompleted: number;
  overallRequired: number;
}

function StudentHero({
  student,
  studentId,
  overallPercent,
  overallCompleted,
  overallRequired,
}: StudentHeroProps) {
  return (
    <section className="student-hero">
      <div className="student-info">
        <div>
          <p className="eyebrow">Your academic overview</p>
          <h1>{student}</h1>
          <p className="student-meta">Honours Bachelor of Science</p>
          <p className="student-meta">Computer Science Major <span aria-hidden="true">·</span> Business Minor</p>
          {studentId && <p className="student-id">Student ID <span>{studentId}</span></p>}
        </div>
      </div>
      <div className="overall-progress-card">
        <div className="overall-label"><p>Overall Progress</p></div>
        <div className="overall-row">
          <strong>{overallPercent}%</strong>
          <span>{overallCompleted} / {overallRequired} credits</span>
        </div>
        <div className="progress-bar hero-progress">
          <div
            className={`progress-fill ${getProgressColorClass(overallPercent)}`}
            style={{ width: `${overallPercent}%` }}
          />
        </div>
        <a href="https://registrar.yorku.ca/graduation/apply" target="_blank" rel="noreferrer" className="convocation-link">
          Apply for Convocation
        </a>
      </div>
    </section>
  );
}

function ProgramSection({
  title,
  label,
  data,
  onCompletedCourseClick,
}: {
  title: string;
  label: string;
  data: ProgramProgress;
  onCompletedCourseClick: (course: Course) => void;
}) {
  const [viewMode, setViewMode] = useState<"all" | "completed">("all");
  const { summary, requirements } = data;

  return (
    <section className="program-card">
      <div className="program-header">
        <div>
          <p className="program-kicker">{label}</p>
          <h2>{title}</h2>
          <p className="program-credits">
            <strong>{summary.total_completed}</strong> of {summary.total_required} credits completed
          </p>
        </div>
        <div className="percent-badge">{summary.progress_percent}%</div>
      </div>

      <div className="progress-bar">
        <div
          className={`progress-fill ${getProgressColorClass(summary.progress_percent)}`}
          style={{ width: `${summary.progress_percent}%` }}
        />
      </div>

      <div className="view-toggle">
        <button
          className={viewMode === "all" ? "active" : ""}
          aria-pressed={viewMode === "all"}
          onClick={() => setViewMode("all")}
        >
          All
        </button>
        <button
          className={viewMode === "completed" ? "active" : ""}
          aria-pressed={viewMode === "completed"}
          onClick={() => setViewMode("completed")}
        >
          Completed
        </button>
      </div>

      <div className="requirements">
        {Object.entries(requirements).map(([key, section]) => (
          <RequirementSection
            key={key}
            title={formatTitle(key)}
            section={section}
            viewMode={viewMode}
            onCompletedCourseClick={onCompletedCourseClick}
          />
        ))}
      </div>
    </section>
  );
}

function RequirementSection({
  title,
  section,
  viewMode,
  onCompletedCourseClick,
}: {
  title: string;
  section: RequirementProgress;
  viewMode: "all" | "completed";
  onCompletedCourseClick: (course: Course) => void;
}) {
  const percent =
    section.required === 0 ? 100 : Math.round((section.completed / section.required) * 100);
  const showMissing = viewMode === "all";

  return (
    <div className="requirement-card">
      <div className="requirement-header">
        <div>
          <h3>{title}</h3>
          <p>{section.completed} / {section.required} credits</p>
        </div>
        <div className="small-badge">{percent}%</div>
      </div>

      <div className="progress-bar">
        <div
          className={`progress-fill ${getProgressColorClass(percent)}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className={showMissing ? "course-grid" : "course-grid completed-only"}>
        <div>
          <h4 className="green">Completed ({section.completed_courses.length})</h4>
          {section.completed_courses.map((course) => (
            <CourseCard
              key={course.code}
              course={course}
              status="completed"
              onCourseClick={() => onCompletedCourseClick(course)}
            />
          ))}
        </div>

        {showMissing && (
          <div>
            <h4 className="red">Missing ({section.missing_courses.length})</h4>
            {section.missing_courses.map((course) => (
              <CourseCard key={course.code} course={course} status="missing" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CourseCard({
  course,
  status,
  onCourseClick,
}: {
  course: Course;
  status: "completed" | "missing";
  onCourseClick?: () => void;
}) {
  const isCompleted = status === "completed";

  return (
    <button
      type="button"
      className={`course-card ${status}`}
      onClick={isCompleted ? onCourseClick : undefined}
      disabled={!isCompleted}
    >
      <div className="course-icon">{isCompleted ? "✓" : "⨉"}</div>
      <span className="course-copy">
        <strong>{course.code}</strong>
        <span>{course.name}</span>
      </span>
      <span className="course-credits">{course.credits} credits</span>
    </button>
  );
}

function CourseModal({ course, onClose }: { course: Course; onClose: () => void }) {
  return (
    <div className="modal-backdrop">
      <section className="course-modal" role="dialog" aria-modal="true" aria-labelledby="course-modal-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close course details">×</button>
        <div className="modal-tags">
          <span>{course.code}</span>
          <span>{course.credits} credits</span>
        </div>

        <h2 id="course-modal-title">{course.name}</h2>
        <p className="modal-description">
          This record tracks course completion and credits. Grades and assessment details are not
          stored.
        </p>
      </section>
    </div>
  );
}

function formatTitle(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function getProgressColorClass(percent: number): string {
  if (percent >= 80) return "progress-green";
  if (percent >= 50) return "progress-orange";
  return "progress-red";
}
