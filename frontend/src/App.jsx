import { useState } from "react";
import axios from "axios";
import {
  Compass,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Briefcase,
  Sparkles,
  Plus,
  X,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api/analyze";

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
      setError("Could not connect to the FastAPI backend. Make sure Uvicorn is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (roleId, stepNum) => {
    const key = `${roleId}-${stepNum}`;
    setCompletedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeRole = results?.recommendations?.[selectedRoleIdx];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <Compass className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                AI-Powered Career Navigator
              </h1>
              <p className="text-xs text-slate-400">Turn your skills into a career roadmap</p>
            </div>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            Explainable ML Engine Active
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Student Profile Input */}
        <section className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 h-fit">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            Student Profile
          </h2>

          <form onSubmit={handleAnalyze} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Degree / Branch</label>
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
                <label className="block text-xs font-medium text-slate-400 mb-1">Graduation Year</label>
                <input
                  type="number"
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Experience Level</label>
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
              <label className="block text-xs font-medium text-slate-400 mb-1">Current Skills</label>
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
              <label className="block text-xs font-medium text-slate-400 mb-1">Career Interests</label>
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
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium rounded-lg transition shadow-lg shadow-indigo-600/20"
            >
              {loading ? "Analyzing Profile..." : "Generate Career Roadmap"}
            </button>

            {error && <p className="text-xs text-rose-400 mt-2">{error}</p>}
          </form>
        </section>

        {/* Right Column: Intelligence Output */}
        <section className="lg:col-span-8 space-y-6">
          {!results ? (
            <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-12 text-center">
              <Compass className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-slate-300">Ready to Map Your Career</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                Enter your degree, skills, and interests on the left to calculate career match scores, skill gaps, and eligible internships.
              </p>
            </div>
          ) : (
            <>
              {/* Top 3 Career Match Cards */}
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Top Recommended Career Paths
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {results.recommendations.map((rec, idx) => (
                    <button
                      key={rec.role_id}
                      onClick={() => setSelectedRoleIdx(idx)}
                      className={`text-left p-4 rounded-xl border transition ${
                        selectedRoleIdx === idx
                          ? "bg-indigo-600/15 border-indigo-500"
                          : "bg-slate-900 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-indigo-400">{rec.domain}</span>
                        <span className="text-sm font-bold text-emerald-400">
                          {rec.match_percentage}% Match
                        </span>
                      </div>
                      <h3 className="font-semibold text-white text-base">{rec.title}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{rec.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Role Deep-Dive: Explainability & Skill Gap */}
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
                      {activeRole.is_eligible ? "Degree & Year Eligible" : "Check Degree Requirements"}
                    </span>
                  </div>

                  {/* Skill Gap Matrix */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
                      <h4 className="text-xs font-semibold uppercase text-emerald-400 mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Matched Skills ({activeRole.matched_skills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeRole.matched_skills.length > 0 ? (
                          activeRole.matched_skills.map((s) => (
                            <span key={s} className="text-xs bg-emerald-500/10 text-emerald-300 px-2.5 py-1 rounded-md">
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
                        <AlertCircle className="w-4 h-4" /> Missing Core Skills ({activeRole.missing_core_skills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {activeRole.missing_core_skills.length > 0 ? (
                          activeRole.missing_core_skills.map((s) => (
                            <span key={s} className="text-xs bg-amber-500/10 text-amber-300 px-2.5 py-1 rounded-md">
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-emerald-400">All core skills covered!</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Learning Roadmap */}
                  <div>
                    <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-indigo-400" />
                      Personalized Step-by-Step Roadmap
                    </h3>
                    <div className="space-y-3">
                      {activeRole.roadmap.map((step) => {
                        const isDone = !!completedSteps[`${activeRole.role_id}-${step.step_number}`];
                        return (
                          <div
                            key={step.step_number}
                            onClick={() => toggleStep(activeRole.role_id, step.step_number)}
                            className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                              isDone
                                ? "bg-slate-950/40 border-emerald-500/40 opacity-75"
                                : "bg-slate-950 border-slate-800 hover:border-slate-700"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isDone}
                              onChange={() => {}}
                              className="mt-1 accent-indigo-500 w-4 h-4"
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-indigo-400">
                                  Step {step.step_number} • {step.phase}
                                </span>
                                <span className="text-xs text-slate-500">~{step.estimated_weeks} weeks</span>
                              </div>
                              <h4 className={`font-medium text-sm mt-0.5 ${isDone ? "line-through text-slate-400" : "text-white"}`}>
                                {step.title}
                              </h4>
                              <p className="text-xs text-slate-400 mt-1">{step.action_item}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Eligibility-Filtered Internships */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-indigo-400" />
                  Eligibility-Matched Internships ({results.matched_internships.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.matched_internships.map((job) => (
                    <div key={job.internship_id} className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-white text-sm">{job.title}</h4>
                          <p className="text-xs text-slate-400">
                            {job.company} • {job.location}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">
                          {job.readiness_score}% Ready
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-3">
                        <span>{job.stipend}</span>
                        <span>•</span>
                        <span>{job.duration}</span>
                        <span>•</span>
                        <span
                          className={
                            job.eligibility_status === "Ready to Apply" ? "text-emerald-400" : "text-amber-400"
                          }
                        >
                          {job.eligibility_status}
                        </span>
                      </div>
                      {job.missing_skills.length > 0 && (
                        <p className="text-xs text-slate-500 mt-2">
                          To improve odds: <span className="text-slate-300">{job.missing_skills.join(", ")}</span>
                        </p>
                      )}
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