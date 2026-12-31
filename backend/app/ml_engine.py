import os  # <--- NEW
import json
from pathlib import Path
from dotenv import load_dotenv  # <--- NEW
from google import genai  # <--- NEW
from google.genai import types  # <--- NEW
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from .schemas import StudentProfile, CareerRecommendation, RoadmapStep, InternshipMatch

# Load backend/.env  <--- NEW
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

ROLES_PATH = BASE_DIR / "data" / "roles.json"
INTERNSHIPS_PATH = BASE_DIR / "data" / "internships.json"

# Initialize Gemini client  <--- NEW
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def normalize(items: list[str]) -> set[str]:
    return {item.strip().lower() for item in items}


def generate_roadmap(
    role: dict,
    matched_skills: list[str],
    missing_core: list[str],
    missing_bonus: list[str],
    experience_level: str,
) -> list[RoadmapStep]:
    """Existing rule-based roadmap (now kept as a reliable fallback)."""
    steps = []
    step_num = 1
    pace_multiplier = 1.5 if experience_level.lower() == "beginner" else 1.0

    if matched_skills:
        steps.append(RoadmapStep(
            step_number=step_num,
            phase="Foundation",
            title=f"Consolidate Core {role['domain']} Fundamentals",
            skills_covered=matched_skills[:3],
            action_item=f"Review best practices and solve intermediate problems using {', '.join(matched_skills[:3])}.",
            estimated_weeks=max(1, int(2 * pace_multiplier))
        ))
        step_num += 1

    if missing_core:
        first_batch = missing_core[:2]
        steps.append(RoadmapStep(
            step_number=step_num,
            phase="Core Skill Gap",
            title=f"Master Essential {role['title']} Skills",
            skills_covered=first_batch,
            action_item=f"Complete structured hands-on modules and labs in {' and '.join(first_batch)}.",
            estimated_weeks=max(2, int(3 * pace_multiplier))
        ))
        step_num += 1

        if len(missing_core) > 2:
            second_batch = missing_core[2:]
            steps.append(RoadmapStep(
                step_number=step_num,
                phase="Core Specialization",
                title="Complete Remaining Core Stack",
                skills_covered=second_batch,
                action_item=f"Build mini-implementations focusing on {', '.join(second_batch)}.",
                estimated_weeks=max(2, int(3 * pace_multiplier))
            ))
            step_num += 1

    steps.append(RoadmapStep(
        step_number=step_num,
        phase="Applied Portfolio",
        title=f"Build an End-to-End {role['title']} Capstone Project",
        skills_covered=role["core_skills"][:4],
        action_item=f"Develop, document, and deploy a production-ready {role['domain']} project on GitHub.",
        estimated_weeks=3
    ))
    step_num += 1

    if missing_bonus:
        steps.append(RoadmapStep(
            step_number=step_num,
            phase="Industry Edge",
            title="Production Tooling & Deployment",
            skills_covered=missing_bonus[:3],
            action_item=f"Add industry-differentiating skills ({', '.join(missing_bonus[:3])}) to stand out in interviews.",
            estimated_weeks=2
        ))

    return steps


# <--- NEW FUNCTION: AI-Powered Roadmap Generator
def generate_ai_roadmap(
    role: dict,
    matched_skills: list[str],
    missing_core: list[str],
    missing_bonus: list[str],
    experience_level: str,
) -> list[RoadmapStep]:
    # If no API key is configured, smoothly fall back to rule-based steps
    if not client:
        return generate_roadmap(role, matched_skills, missing_core, missing_bonus, experience_level)

    prompt = f"""
    You are an expert technical career mentor.
    Create a personalized 5-step learning roadmap for a college student targeting the role: {role['title']} ({role['domain']}).

    Student Details:
    - Experience Level: {experience_level}
    - Skills they already have: {', '.join(matched_skills) if matched_skills else 'None yet'}
    - Missing core skills to learn: {', '.join(missing_core) if missing_core else 'None'}
    - Bonus/edge skills to learn: {', '.join(missing_bonus) if missing_bonus else 'None'}

    Return a JSON list of exactly 5 objects. Each object MUST have these exact keys:
    - "step_number": integer (1 to 5)
    - "phase": short label (e.g., "Foundation", "Core Skill Gap", "Applied Portfolio", "Industry Edge")
    - "title": concise, motivating step title
    - "skills_covered": list of 2 to 4 skill strings
    - "action_item": 1 specific, actionable sentence telling them what to build or practice
    - "estimated_weeks": integer (1 to 4)
    """

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.4,
            ),
        )
        raw_steps = json.loads(response.text)
        return [RoadmapStep(**step) for step in raw_steps]
    except Exception as e:
        print(f"AI roadmap generation failed, using fallback: {e}")
        return generate_roadmap(role, matched_skills, missing_core, missing_bonus, experience_level)


def match_internships(profile: StudentProfile, top_role_ids: list[str]) -> list[InternshipMatch]:
    internships = load_json(INTERNSHIPS_PATH)
    student_skills_norm = normalize(profile.skills)
    matched_results = []

    for job in internships:
        degree_ok = any(d.lower() in profile.degree.lower() for d in job["eligible_degrees"])
        year_ok = profile.grad_year in job["eligible_grad_years"]

        if not (degree_ok and year_ok):
            continue

        req_skills = job["required_skills"]
        pref_skills = job["preferred_skills"]

        matched_req = [s for s in req_skills if s.lower() in student_skills_norm]
        matched_pref = [s for s in pref_skills if s.lower() in student_skills_norm]
        missing = [s for s in (req_skills + pref_skills) if s.lower() not in student_skills_norm]

        req_score = len(matched_req) / len(req_skills) if req_skills else 1.0
        pref_score = len(matched_pref) / len(pref_skills) if pref_skills else 0.0
        role_bonus = 0.1 if job["role_id"] in top_role_ids else 0.0

        readiness = round(min(((req_score * 0.65) + (pref_score * 0.25) + role_bonus) * 100, 99.0), 1)
        status = "Ready to Apply" if req_score >= 0.65 else "Upskill Required"

        matched_results.append(InternshipMatch(
            internship_id=job["internship_id"],
            title=job["title"],
            company=job["company"],
            location=job["location"],
            stipend=job["stipend"],
            duration=job["duration"],
            readiness_score=readiness,
            matched_skills=matched_req + matched_pref,
            missing_skills=missing[:4],
            eligibility_status=status
        ))

    matched_results.sort(key=lambda x: x.readiness_score, reverse=True)
    return matched_results


def analyze_student_profile(profile: StudentProfile) -> tuple[list[CareerRecommendation], list[InternshipMatch]]:
    roles = load_json(ROLES_PATH)
    student_skills_norm = normalize(profile.skills)
    student_interests_norm = normalize(profile.interests)

    student_doc = " ".join(profile.skills + profile.interests)
    role_docs = [
        " ".join(r["core_skills"] * 2 + r["bonus_skills"] + [r["domain"], r["description"]])
        for r in roles
    ]

    vectorizer = TfidfVectorizer(stop_words="english")
    tfidf_matrix = vectorizer.fit_transform([student_doc] + role_docs)
    cosine_scores = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    results = []
    for idx, role in enumerate(roles):
        matched_core = [s for s in role["core_skills"] if s.lower() in student_skills_norm]
        matched_bonus = [s for s in role["bonus_skills"] if s.lower() in student_skills_norm]
        matched_all = matched_core + matched_bonus

        missing_core = [s for s in role["core_skills"] if s.lower() not in student_skills_norm]
        missing_bonus = [s for s in role["bonus_skills"] if s.lower() not in student_skills_norm]

        core_ratio = len(matched_core) / len(role["core_skills"]) if role["core_skills"] else 0
        bonus_ratio = len(matched_bonus) / len(role["bonus_skills"]) if role["bonus_skills"] else 0
        semantic_score = float(cosine_scores[idx])
        interest_boost = 0.1 if role["domain"].lower() in student_interests_norm else 0.0

        raw_score = (core_ratio * 0.55) + (bonus_ratio * 0.20) + (semantic_score * 0.15) + interest_boost
        match_percentage = round(min(raw_score * 100, 99.0), 1)

        degree_match = any(d.lower() in profile.degree.lower() for d in role["eligible_degrees"])
        is_eligible = degree_match and (profile.grad_year >= role["min_grad_year"])

        explanation_parts = []
        if matched_core:
            explanation_parts.append(f"You already possess {len(matched_core)}/{len(role['core_skills'])} core skills ({', '.join(matched_core)}).")
        else:
            explanation_parts.append("This is a pivot role where you will build foundational skills from scratch.")

        if role["domain"].lower() in student_interests_norm:
            explanation_parts.append(f"Directly aligns with your stated interest in {role['domain']}.")

        if missing_core:
            explanation_parts.append(f"Focus next on {', '.join(missing_core[:3])} to unlock internship readiness.")

        # <--- UPDATED: calls AI roadmap (with automatic fallback)
        roadmap = generate_ai_roadmap(role, matched_all, missing_core, missing_bonus, profile.experience_level)

        results.append(CareerRecommendation(
            role_id=role["role_id"],
            title=role["title"],
            domain=role["domain"],
            description=role["description"],
            match_percentage=match_percentage,
            matched_skills=matched_all,
            missing_core_skills=missing_core,
            missing_bonus_skills=missing_bonus,
            explanation=" ".join(explanation_parts),
            is_eligible=is_eligible,
            roadmap=roadmap
        ))

    results.sort(key=lambda x: x.match_percentage, reverse=True)
    top_roles = results[:3]
    top_role_ids = [r.role_id for r in top_roles]
    internships = match_internships(profile, top_role_ids)

    return top_roles, internshipsimport os  # <--- NEW
import json
from pathlib import Path
from dotenv import load_dotenv  # <--- NEW
from google import genai  # <--- NEW
from google.genai import types  # <--- NEW
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from .schemas import StudentProfile, CareerRecommendation, RoadmapStep, InternshipMatch

# Load backend/.env  <--- NEW
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

ROLES_PATH = BASE_DIR / "data" / "roles.json"
INTERNSHIPS_PATH = BASE_DIR / "data" / "internships.json"

# Initialize Gemini client  <--- NEW
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def normalize(items: list[str]) -> set[str]:
    return {item.strip().lower() for item in items}


def generate_roadmap(
    role: dict,
    matched_skills: list[str],
    missing_core: list[str],
    missing_bonus: list[str],
    experience_level: str,
) -> list[RoadmapStep]:
    """Existing rule-based roadmap (now kept as a reliable fallback)."""
    steps = []
    step_num = 1
    pace_multiplier = 1.5 if experience_level.lower() == "beginner" else 1.0

    if matched_skills:
        steps.append(RoadmapStep(
            step_number=step_num,
            phase="Foundation",
            title=f"Consolidate Core {role['domain']} Fundamentals",
            skills_covered=matched_skills[:3],
            action_item=f"Review best practices and solve intermediate problems using {', '.join(matched_skills[:3])}.",
            estimated_weeks=max(1, int(2 * pace_multiplier))
        ))
        step_num += 1

    if missing_core:
        first_batch = missing_core[:2]
        steps.append(RoadmapStep(
            step_number=step_num,
            phase="Core Skill Gap",
            title=f"Master Essential {role['title']} Skills",
            skills_covered=first_batch,
            action_item=f"Complete structured hands-on modules and labs in {' and '.join(first_batch)}.",
            estimated_weeks=max(2, int(3 * pace_multiplier))
        ))
        step_num += 1

        if len(missing_core) > 2:
            second_batch = missing_core[2:]
            steps.append(RoadmapStep(
                step_number=step_num,
                phase="Core Specialization",
                title="Complete Remaining Core Stack",
                skills_covered=second_batch,
                action_item=f"Build mini-implementations focusing on {', '.join(second_batch)}.",
                estimated_weeks=max(2, int(3 * pace_multiplier))
            ))
            step_num += 1

    steps.append(RoadmapStep(
        step_number=step_num,
        phase="Applied Portfolio",
        title=f"Build an End-to-End {role['title']} Capstone Project",
        skills_covered=role["core_skills"][:4],
        action_item=f"Develop, document, and deploy a production-ready {role['domain']} project on GitHub.",
        estimated_weeks=3
    ))
    step_num += 1

    if missing_bonus:
        steps.append(RoadmapStep(
            step_number=step_num,
            phase="Industry Edge",
            title="Production Tooling & Deployment",
            skills_covered=missing_bonus[:3],
            action_item=f"Add industry-differentiating skills ({', '.join(missing_bonus[:3])}) to stand out in interviews.",
            estimated_weeks=2
        ))

    return steps


# <--- NEW FUNCTION: AI-Powered Roadmap Generator
def generate_ai_roadmap(
    role: dict,
    matched_skills: list[str],
    missing_core: list[str],
    missing_bonus: list[str],
    experience_level: str,
) -> list[RoadmapStep]:
    # If no API key is configured, smoothly fall back to rule-based steps
    if not client:
        return generate_roadmap(role, matched_skills, missing_core, missing_bonus, experience_level)

    prompt = f"""
    You are an expert technical career mentor.
    Create a personalized 5-step learning roadmap for a college student targeting the role: {role['title']} ({role['domain']}).

    Student Details:
    - Experience Level: {experience_level}
    - Skills they already have: {', '.join(matched_skills) if matched_skills else 'None yet'}
    - Missing core skills to learn: {', '.join(missing_core) if missing_core else 'None'}
    - Bonus/edge skills to learn: {', '.join(missing_bonus) if missing_bonus else 'None'}

    Return a JSON list of exactly 5 objects. Each object MUST have these exact keys:
    - "step_number": integer (1 to 5)
    - "phase": short label (e.g., "Foundation", "Core Skill Gap", "Applied Portfolio", "Industry Edge")
    - "title": concise, motivating step title
    - "skills_covered": list of 2 to 4 skill strings
    - "action_item": 1 specific, actionable sentence telling them what to build or practice
    - "estimated_weeks": integer (1 to 4)
    """

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.4,
            ),
        )
        raw_steps = json.loads(response.text)
        return [RoadmapStep(**step) for step in raw_steps]
    except Exception as e:
        print(f"AI roadmap generation failed, using fallback: {e}")
        return generate_roadmap(role, matched_skills, missing_core, missing_bonus, experience_level)


def match_internships(profile: StudentProfile, top_role_ids: list[str]) -> list[InternshipMatch]:
    internships = load_json(INTERNSHIPS_PATH)
    student_skills_norm = normalize(profile.skills)
    matched_results = []

    for job in internships:
        degree_ok = any(d.lower() in profile.degree.lower() for d in job["eligible_degrees"])
        year_ok = profile.grad_year in job["eligible_grad_years"]

        if not (degree_ok and year_ok):
            continue

        req_skills = job["required_skills"]
        pref_skills = job["preferred_skills"]

        matched_req = [s for s in req_skills if s.lower() in student_skills_norm]
        matched_pref = [s for s in pref_skills if s.lower() in student_skills_norm]
        missing = [s for s in (req_skills + pref_skills) if s.lower() not in student_skills_norm]

        req_score = len(matched_req) / len(req_skills) if req_skills else 1.0
        pref_score = len(matched_pref) / len(pref_skills) if pref_skills else 0.0
        role_bonus = 0.1 if job["role_id"] in top_role_ids else 0.0

        readiness = round(min(((req_score * 0.65) + (pref_score * 0.25) + role_bonus) * 100, 99.0), 1)
        status = "Ready to Apply" if req_score >= 0.65 else "Upskill Required"

        matched_results.append(InternshipMatch(
            internship_id=job["internship_id"],
            title=job["title"],
            company=job["company"],
            location=job["location"],
            stipend=job["stipend"],
            duration=job["duration"],
            readiness_score=readiness,
            matched_skills=matched_req + matched_pref,
            missing_skills=missing[:4],
            eligibility_status=status
        ))

    matched_results.sort(key=lambda x: x.readiness_score, reverse=True)
    return matched_results


def analyze_student_profile(profile: StudentProfile) -> tuple[list[CareerRecommendation], list[InternshipMatch]]:
    roles = load_json(ROLES_PATH)
    student_skills_norm = normalize(profile.skills)
    student_interests_norm = normalize(profile.interests)

    student_doc = " ".join(profile.skills + profile.interests)
    role_docs = [
        " ".join(r["core_skills"] * 2 + r["bonus_skills"] + [r["domain"], r["description"]])
        for r in roles
    ]

    vectorizer = TfidfVectorizer(stop_words="english")
    tfidf_matrix = vectorizer.fit_transform([student_doc] + role_docs)
    cosine_scores = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    results = []
    for idx, role in enumerate(roles):
        matched_core = [s for s in role["core_skills"] if s.lower() in student_skills_norm]
        matched_bonus = [s for s in role["bonus_skills"] if s.lower() in student_skills_norm]
        matched_all = matched_core + matched_bonus

        missing_core = [s for s in role["core_skills"] if s.lower() not in student_skills_norm]
        missing_bonus = [s for s in role["bonus_skills"] if s.lower() not in student_skills_norm]

        core_ratio = len(matched_core) / len(role["core_skills"]) if role["core_skills"] else 0
        bonus_ratio = len(matched_bonus) / len(role["bonus_skills"]) if role["bonus_skills"] else 0
        semantic_score = float(cosine_scores[idx])
        interest_boost = 0.1 if role["domain"].lower() in student_interests_norm else 0.0

        raw_score = (core_ratio * 0.55) + (bonus_ratio * 0.20) + (semantic_score * 0.15) + interest_boost
        match_percentage = round(min(raw_score * 100, 99.0), 1)

        degree_match = any(d.lower() in profile.degree.lower() for d in role["eligible_degrees"])
        is_eligible = degree_match and (profile.grad_year >= role["min_grad_year"])

        explanation_parts = []
        if matched_core:
            explanation_parts.append(f"You already possess {len(matched_core)}/{len(role['core_skills'])} core skills ({', '.join(matched_core)}).")
        else:
            explanation_parts.append("This is a pivot role where you will build foundational skills from scratch.")

        if role["domain"].lower() in student_interests_norm:
            explanation_parts.append(f"Directly aligns with your stated interest in {role['domain']}.")

        if missing_core:
            explanation_parts.append(f"Focus next on {', '.join(missing_core[:3])} to unlock internship readiness.")

        # <--- UPDATED: calls AI roadmap (with automatic fallback)
        roadmap = generate_ai_roadmap(role, matched_all, missing_core, missing_bonus, profile.experience_level)

        results.append(CareerRecommendation(
            role_id=role["role_id"],
            title=role["title"],
            domain=role["domain"],
            description=role["description"],
            match_percentage=match_percentage,
            matched_skills=matched_all,
            missing_core_skills=missing_core,
            missing_bonus_skills=missing_bonus,
            explanation=" ".join(explanation_parts),
            is_eligible=is_eligible,
            roadmap=roadmap
        ))

    results.sort(key=lambda x: x.match_percentage, reverse=True)
    top_roles = results[:3]
    top_role_ids = [r.role_id for r in top_roles]
    internships = match_internships(profile, top_role_ids)

    return top_roles, internships