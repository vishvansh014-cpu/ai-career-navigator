from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .schemas import StudentProfile, AnalysisResponse
from .ml_engine import analyze_student_profile

app = FastAPI(title="AI Career Navigator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "online", "message": "Career Navigator API is running"}

@app.post("/api/analyze", response_model=AnalysisResponse)
def analyze_profile(profile: StudentProfile):
    recommendations, internships = analyze_student_profile(profile)
    return AnalysisResponse(
        recommendations=recommendations,
        matched_internships=internships
    )