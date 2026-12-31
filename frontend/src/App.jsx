import { useState } from "react";
import ThreeBackground from "./components/ThreeBackground";
import axios from "axios";
// import {
//   Compass,
//   CheckCircle2,
//   AlertCircle,
//   BookOpen,
//   Briefcase,
//   Sparkles,
//   Plus,
//   X,
//   Lock,
//   Trophy,
//   ChevronDown,
// } from "lucide-react";
import {
  Compass,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Briefcase,
  Sparkles,
  Plus,
  X,
  Trophy,
  ChevronDown,
  ExternalLink,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api/analyze";

// Horizontal offsets (in % of path width) to create the winding S-curve like a level map
const CURVE_OFFSETS = [50, 22, 50, 78, 50, 22, 50, 78];
// Generates live, pre-filtered internship search links for each platform
const getPlatformLinks = (roleTitle) => {
  const encoded = encodeURIComponent(roleTitle);
  const slug = roleTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return [
    {
      name: "LinkedIn",
      url: `https://www.linkedin.com/jobs/search/?keywords=${encoded}&f_E=1&f_JT=I`,
      style: "bg-sky-500/10 text-sky-400 border-sky-500/30 hover:bg-sky-500/20",
    },
    {
      name: "Internshala",
      url: `https://internshala.com/internships/${slug}-internship/`,
      style: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20",
    },
    {
      name: "Unstop",
      url: `https://unstop.com/internships?searchTerm=${encoded}`,
      style: "bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20",
    },
    {
      name: "Naukri",
      url: `https://www.naukri.com/${slug}-jobs?experience=0`,
      style: "bg-indigo-500/10 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20",
    },
  ];
};

export default function App() {
  const [degree, setDegree] = useState("B.Tech AIML");
  const [gradYear, setGradYear] = useState(2027);
  const [experience, setExperience] = useState("Beginner");
  const [skills, setSkills] = useState(["Python", "C++", "Machine Learning", "React"]);
  const [skillInput, setSkillInput] = useState("");
  const [interests, setInterests] = useState(["Artificial Intelligence"]);
  const [interestInput, setInterestInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState({});

  const addTag = (value, list, setList, clearInput) => {
    const trimmed = value.trim();
    if (trimmed && !list.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setList([...list, trimmed]);
    }
    clearInput("");
  };

  const removeTag = (index, list, setList) => {
    setList(list.filter((_, idx) => idx !== index));
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await axios.post(API_URL, {
        degree,
        grad_year: Number(gradYear),
        skills,
        interests,
        experience_level: experience,
      });
      setResults(response.data);
      setSelectedRoleIdx(0);
      setCompletedSteps({});
    } catch (err) {
      setError(
        "Could not connect to the FastAPI backend. Make sure Uvicorn is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (roleId, stepNum) => {
    const key = `${roleId}-${stepNum}`;
    setCompletedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeRole = results?.recommendations?.[selectedRoleIdx];

  // Build winding path nodes: 3 major recommendation nodes + roadmap step nodes for active role
  const buildMapNodes = () => {
    if (!results?.recommendations) return [];
    const nodes = [];

    results.recommendations.forEach((rec, idx) => {
      nodes.push({
        type: "role",
        id: `role-${rec.role_id}`,
        roleIdx: idx,
        data: rec,
        offsetX: CURVE_OFFSETS[nodes.length % CURVE_OFFSETS.length],
      });

      // Expand the roadmap steps right beneath the currently selected recommendation dot
      if (idx === selectedRoleIdx && rec.roadmap?.length) {
        rec.roadmap.forEach((step) => {
          nodes.push({
            type: "step",
            id: `step-${rec.role_id}-${step.step_number}`,
            roleId: rec.role_id,
            data: step,
            offsetX: CURVE_OFFSETS[nodes.length % CURVE_OFFSETS.length],
          });
        });
      }
    });

    return nodes;
  };

  const mapNodes = buildMapNodes();

  // Compute SVG vertical coordinates for the smooth winding path line
  const ROW_HEIGHT = 112;
  const svgHeight = Math.max(mapNodes.length * ROW_HEIGHT, 240);

  const buildSvgPath = () => {
    if (mapNodes.length < 2) return "";
    const points = mapNodes.map((n, i) => ({
      x: n.offsetX, // percentage on 0..100 viewBox width
      y: i * ROW_HEIGHT + ROW_HEIGHT / 2,
    }));

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const midY = (prev.y + curr.y) / 2;
      d += ` C ${prev.x} ${midY}, ${curr.x} ${midY}, ${curr.x} ${curr.y}`;
    }
    return d;
  };

  const completedCountForActive = activeRole
    ? activeRole.roadmap.filter((s) => completedSteps[`${activeRole.role_id}-${s.step_number}`])
        .length
    : 0;

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px] text-slate-100 font-sans">
      {/* Top Navbar */}
      <ThreeBackground />
      <header className="border-b border-slate-800 bg-slate-900/85 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-600/30">
              <Compass className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                AI-Powered Career Navigator
              </h1>
              <p className="text-xs text-slate-400">
                Interactive step-by-step career level map
              </p>
            </div>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            Explainable ML Engine Active
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: CONSTANT / STICKY STUDENT PROFILE */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            Student Profile
          </h2>

          <form onSubmit={handleAnalyze} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Degree / Branch
              </label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="e.g., B.Tech AIML, BCA, B.Sc CS"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Graduation Year
                </label>
                <input
                  type="number"
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Experience Level
                </label>
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                </select>
              </div>
            </div>

            {/* Skills Input */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Current Skills
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag(skillInput, skills, setSkills, setSkillInput);
                    }
                  }}
                  placeholder="Add a skill (e.g., SQL, Docker)"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => addTag(skillInput, skills, setSkills, setSkillInput)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((skill, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-xs bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-full"
                  >
                    {skill}
                    <button type="button" onClick={() => removeTag(i, skills, setSkills)}>
                      <X className="w-3 h-3 hover:text-white" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Interests Input */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Career Interests
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag(interestInput, interests, setInterests, setInterestInput);
                    }
                  }}
                  placeholder="e.g., Web Development, Cloud"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => addTag(interestInput, interests, setInterests, setInterestInput)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {interests.map((item, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-xs bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-full"
                  >
                    {item}
                    <button type="button" onClick={() => removeTag(i, interests, setInterests)}>
                      <X className="w-3 h-3 hover:text-white" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium rounded-lg transition shadow-lg shadow-indigo-600/25 cursor-pointer"
            >
              {loading ? "Generating Level Map..." : "Generate Career Roadmap"}
            </button>

            {error && <p className="text-xs text-rose-400 mt-2">{error}</p>}
          </form>
        </aside>

        {/* RIGHT COLUMN: WINDING DOT PATH MAP + DETAILS */}
        <section className="lg:col-span-8 space-y-6">
          {!results ? (
            <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-14 text-center">
              <Compass className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-slate-300">Ready to Map Your Career</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                Enter your degree, skills, and interests on the left to generate your
                step-by-step interactive career map.
              </p>
            </div>
          ) : (
            <>
              {/* WINDING LEVEL-MAP CONTAINER */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                {/* Ambient gradient backdrop */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/50 via-slate-900/20 to-slate-950 pointer-events-none" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-6">
                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-400">
                      Career Path Map
                    </h2>
                    <p className="text-xs text-slate-400">
                      Each major dot is a top recommendation — click any dot to explore its steps
                    </p>
                  </div>
                  {activeRole && (
                    <span className="text-xs px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-medium">
                      {completedCountForActive} / {activeRole.roadmap.length} Steps Completed
                    </span>
                  )}
                </div>

                {/* SVG CURVED PATH + INTERACTIVE NODES */}
                <div className="relative z-10 w-full max-w-2xl mx-auto" style={{ height: `${svgHeight}px` }}>
                  {/* Dashed / Glowing S-Curve Path */}
                  <svg
                    viewBox={`0 0 100 ${svgHeight}`}
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <path
                      d={buildSvgPath()}
                      fill="none"
                      stroke="rgba(99, 102, 241, 0.25)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d={buildSvgPath()}
                      fill="none"
                      stroke="url(#pathGradient)"
                      strokeWidth="1.2"
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="pathGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#818cf8" />
                        <stop offset="50%" stopColor="#c084fc" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                    </defs>
                  </svg>

                  {/* Map Dots (Roles + Roadmap Steps) */}
                  {mapNodes.map((node, index) => {
                    const topPx = index * ROW_HEIGHT + ROW_HEIGHT / 2;
                    const isLeftSide = node.offsetX < 50;

                    if (node.type === "role") {
                      const rec = node.data;
                      const isSelected = node.roleIdx === selectedRoleIdx;

                      return (
                        <div
                          key={node.id}
                          style={{ top: `${topPx}px`, left: `${node.offsetX}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center"
                        >
                          {/* Glowing Major Recommendation Dot */}
                          <button
                            type="button"
                            onClick={() => setSelectedRoleIdx(node.roleIdx)}
                            className={`relative w-16 h-16 rounded-full flex flex-col items-center justify-center border-4 transition-all duration-300 cursor-pointer shadow-xl ${
                              isSelected
                                ? "bg-indigo-600 border-emerald-400 scale-110 shadow-indigo-500/50 ring-4 ring-indigo-500/30"
                                : "bg-slate-800 border-indigo-400/70 hover:scale-105 hover:border-indigo-300 shadow-slate-950"
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase text-indigo-200 leading-none">
                              #{node.roleIdx + 1}
                            </span>
                            <span className="text-xs font-extrabold text-white mt-0.5">
                              {Math.round(rec.match_percentage)}%
                            </span>
                            {isSelected && (
                              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center">
                                <Trophy className="w-3 h-3 text-slate-950" />
                              </span>
                            )}
                          </button>

                          {/* Floating Label Card next to the dot */}
                          <button
                            type="button"
                            onClick={() => setSelectedRoleIdx(node.roleIdx)}
                            className={`absolute w-48 sm:w-56 text-left p-2.5 rounded-xl border backdrop-blur transition cursor-pointer ${
                              isLeftSide
                                ? "left-20"
                                : node.offsetX > 50
                                ? "right-20 text-right"
                                : "left-20"
                            } ${
                              isSelected
                                ? "bg-indigo-600/20 border-indigo-500 text-white shadow-lg"
                                : "bg-slate-950/85 border-slate-800 hover:border-slate-600 text-slate-200"
                            }`}
                          >
                            <div
                              className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider ${
                                node.offsetX > 50 ? "justify-end" : "justify-start"
                              }`}
                            >
                              <span className="text-indigo-400">{rec.domain}</span>
                              {!isSelected && <ChevronDown className="w-3 h-3 text-slate-400" />}
                            </div>
                            <p className="text-sm font-bold leading-snug">{rec.title}</p>
                          </button>
                        </div>
                      );
                    }

                    // Roadmap Step Dot
                    const step = node.data;
                    const isDone = !!completedSteps[`${node.roleId}-${step.step_number}`];

                    return (
                      <div
                        key={node.id}
                        style={{ top: `${topPx}px`, left: `${node.offsetX}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center"
                      >
                        <button
                          type="button"
                          onClick={() => toggleStep(node.roleId, step.step_number)}
                          title={`Click to mark Step ${step.step_number} ${isDone ? "incomplete" : "done"}`}
                          className={`w-11 h-11 rounded-full border-2 flex items-center justify-center font-bold text-xs transition-all cursor-pointer shadow-lg ${
                            isDone
                              ? "bg-emerald-500 border-emerald-200 text-slate-950 scale-105 shadow-emerald-500/30"
                              : "bg-slate-950 border-purple-400/80 text-purple-200 hover:scale-110 hover:bg-purple-950/60"
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-5 h-5" /> : step.step_number}
                        </button>

                        {/* Step Label Card */}
                        <div
                          onClick={() => toggleStep(node.roleId, step.step_number)}
                          className={`absolute w-48 sm:w-56 p-2.5 rounded-xl border cursor-pointer transition ${
                            isLeftSide
                              ? "left-14"
                              : node.offsetX > 50
                              ? "right-14 text-right"
                              : "left-14"
                          } ${
                            isDone
                              ? "bg-emerald-950/30 border-emerald-500/40 opacity-80"
                              : "bg-slate-950/90 border-slate-800 hover:border-purple-500/50"
                          }`}
                        >
                          <p className="text-[10px] font-semibold text-purple-400 uppercase">
                            Step {step.step_number} • ~{step.estimated_weeks}w
                          </p>
                          <p
                            className={`text-xs font-medium leading-tight mt-0.5 ${
                              isDone ? "line-through text-slate-400" : "text-slate-100"
                            }`}
                          >
                            {step.title}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SELECTED ROLE DEEP-DIVE: EXPLAINABILITY & SKILL GAP */}
              {activeRole && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <h2 className="text-xl font-bold text-white">{activeRole.title}</h2>
                      <p className="text-sm text-slate-300 mt-1">{activeRole.explanation}</p>
                    </div>
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-medium ${
                        activeRole.is_eligible
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      }`}
                    >
                      {activeRole.is_eligible
                        ? "Degree & Year Eligible"
                        : "Check Degree Requirements"}
                    </span>
                  </div>

                  {/* Skill Gap Matrix */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
                      <h4 className="text-xs font-semibold uppercase text-emerald-400 mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Matched Skills (
                        {activeRole.matched_skills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeRole.matched_skills.length > 0 ? (
                          activeRole.matched_skills.map((s) => (
                            <span
                              key={s}
                              className="text-xs bg-emerald-500/10 text-emerald-300 px-2.5 py-1 rounded-md"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">None yet</span>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
                      <h4 className="text-xs font-semibold uppercase text-amber-400 mb-2 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" /> Missing Core Skills (
                        {activeRole.missing_core_skills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeRole.missing_core_skills.length > 0 ? (
                          activeRole.missing_core_skills.map((s) => (
                            <span
                              key={s}
                              className="text-xs bg-amber-500/10 text-amber-300 px-2.5 py-1 rounded-md"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-emerald-400">
                            All core skills covered!
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Eligibility-Filtered Internships */}
              {/* Eligibility-Filtered Internships + Direct Platform Links */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-base font-semibold text-white flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-indigo-400" />
                      Eligibility-Matched Internships ({results.matched_internships.length})
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Jump directly to live listings on LinkedIn, Internshala, Unstop & Naukri
                    </p>
                  </div>

                  {/* Quick-search live bar for the currently selected Career Role */}
                  {activeRole && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-400 mr-1">
                        Live {activeRole.title}:
                      </span>
                      {getPlatformLinks(`${activeRole.title} Intern`).map((platform) => (
                        <a
                          key={platform.name}
                          href={platform.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border transition ${platform.style}`}
                        >
                          {platform.name}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.matched_internships.map((job) => (
                    <div
                      key={job.internship_id}
                      className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between transition"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-semibold text-white text-sm">{job.title}</h4>
                            <p className="text-xs text-slate-400">
                              {job.company} • {job.location}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded shrink-0">
                            {job.readiness_score}% Ready
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-3">
                          <span>{job.stipend}</span>
                          <span>•</span>
                          <span>{job.duration}</span>
                          <span>•</span>
                          <span
                            className={
                              job.eligibility_status === "Ready to Apply"
                                ? "text-emerald-400"
                                : "text-amber-400"
                            }
                          >
                            {job.eligibility_status}
                          </span>
                        </div>

                        {job.missing_skills.length > 0 && (
                          <p className="text-xs text-slate-500 mt-2">
                            To improve odds:{" "}
                            <span className="text-slate-300">
                              {job.missing_skills.join(", ")}
                            </span>
                          </p>
                        )}
                      </div>

                      {/* Direct Apply / Search Buttons per Card */}
                      <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                        {getPlatformLinks(job.title).map((platform) => (
                          <a
                            key={platform.name}
                            href={platform.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md border transition ${platform.style}`}
                          >
                            {platform.name}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}