from pydantic import BaseModel
from typing import List

class StudentProfile(BaseModel):
    degree: str
    grad_year: int
    skills: List[str]
    interests: List[str]
    experience_level: str = "Beginner"

class RoadmapStep(BaseModel):
    step_number: int
    phase: str
    title: str
    skills_covered: List[str]
    action_item: str
    estimated_weeks: int

class InternshipMatch(BaseModel):
    internship_id: str
    title: str
    company: str
    location: str
    stipend: str
    duration: str
    readiness_score: float
    matched_skills: List[str]
    missing_skills: List[str]
    eligibility_status: str

class CareerRecommendation(BaseModel):
    role_id: str
    title: str
    domain: str
    description: str
    match_percentage: float
    matched_skills: List[str]
    missing_core_skills: List[str]
    missing_bonus_skills: List[str]
    explanation: str
    is_eligible: bool
    roadmap: List[RoadmapStep]

class AnalysisResponse(BaseModel):
    recommendations: List[CareerRecommendation]
    matched_internships: List[InternshipMatch]