import firebase_admin
from firebase_admin import credentials, auth, firestore
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
from datetime import datetime

# Initialize Firebase Admin
cred_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "/app/backend/serviceAccountKey.json")
db = None

try:
    if cred_path and os.path.exists(cred_path):
        cred = credentials.Certificate(cred_path)
        try:
            firebase_admin.get_app()
        except ValueError:
            firebase_admin.initialize_app(cred)
        db = firestore.client()
        print("Firebase initialized successfully")
    else:
        print("Warning: Firebase credentials not found!")
except Exception as e:
    print(f"Error initializing Firebase: {e}")
    db = None

app = FastAPI()
api_router = APIRouter(prefix="/api")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Models ---
class UserRegister(BaseModel):
    email: str
    role: str = "student" # student, teacher, admin
    displayName: Optional[str] = ""

class CourseCreate(BaseModel):
    title: str
    description: str
    thumbnail: str
    price: float
    zoomLink: Optional[str] = ""
    teacherName: str

class Enrollment(BaseModel):
    courseId: str

# --- Middleware ---
async def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    token = authorization.split(" ")[1]
    try:
        decoded_token = auth.verify_id_token(token)
        return decoded_token
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")

# --- Routes ---

@api_router.get("/")
async def root():
    return {"message": "ZenAegis LMS API is running"}

# Auth & User Management
@api_router.post("/auth/register")
async def register_user(user_data: UserRegister, user=Depends(get_current_user)):
    # The user is already created in Firebase Auth on frontend. 
    # We just need to create the Firestore document.
    uid = user['uid']
    
    doc_ref = db.collection("users").document(uid)
    doc_ref.set({
        "email": user_data.email,
        "role": user_data.role,
        "displayName": user_data.displayName,
        "createdAt": datetime.utcnow(),
        "enrolledCourses": []
    })
    return {"message": "User profile created"}

@api_router.get("/auth/me")
async def get_my_profile(user=Depends(get_current_user)):
    uid = user['uid']
    doc = db.collection("users").document(uid).get()
    if doc.exists:
        return doc.to_dict()
    raise HTTPException(status_code=404, detail="User not found")

@api_router.get("/users")
async def get_all_users(user=Depends(get_current_user)):
    # Check if admin
    admin_doc = db.collection("users").document(user['uid']).get()
    if not admin_doc.exists or admin_doc.to_dict().get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
        
    users = []
    docs = db.collection("users").stream()
    for doc in docs:
        u = doc.to_dict()
        u['id'] = doc.id
        users.append(u)
    return users

# Course Management
@api_router.post("/courses")
async def create_course(course: CourseCreate, user=Depends(get_current_user)):
    # Check if teacher or admin
    user_doc = db.collection("users").document(user['uid']).get()
    role = user_doc.to_dict().get("role")
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Only teachers can create courses")

    new_course = {
        "title": course.title,
        "description": course.description,
        "thumbnail": course.thumbnail,
        "price": course.price,
        "zoomLink": course.zoomLink,
        "teacherId": user['uid'],
        "teacherName": course.teacherName,
        "studentsCount": 0,
        "createdAt": datetime.utcnow()
    }
    
    _, ref = db.collection("courses").add(new_course)
    return {"id": ref.id, "message": "Course created"}

@api_router.get("/courses")
async def get_courses():
    if db is None:
        raise HTTPException(status_code=503, detail="Database not available")
    
    courses = []
    docs = db.collection("courses").stream()
    for doc in docs:
        c = doc.to_dict()
        c['id'] = doc.id
        # Don't expose Zoom link to public
        if 'zoomLink' in c:
            del c['zoomLink']
        courses.append(c)
    return courses

@api_router.get("/courses/my-teaching")
async def get_teaching_courses(user=Depends(get_current_user)):
    courses = []
    docs = db.collection("courses").where("teacherId", "==", user['uid']).stream()
    for doc in docs:
        c = doc.to_dict()
        c['id'] = doc.id
        courses.append(c)
    return courses

@api_router.post("/courses/{course_id}/enroll")
async def enroll_course(course_id: str, user=Depends(get_current_user)):
    uid = user['uid']
    
    # Add to user's enrolledCourses
    user_ref = db.collection("users").document(uid)
    user_doc = user_ref.get()
    if not user_doc.exists:
        raise HTTPException(status_code=404, detail="User not found")
        
    current_enrolled = user_doc.to_dict().get("enrolledCourses", [])
    if course_id in current_enrolled:
        return {"message": "Already enrolled"}
        
    current_enrolled.append(course_id)
    user_ref.update({"enrolledCourses": current_enrolled})
    
    # Increment student count
    course_ref = db.collection("courses").document(course_id)
    course_doc = course_ref.get()
    if course_doc.exists:
        current_count = course_doc.to_dict().get("studentsCount", 0)
        course_ref.update({"studentsCount": current_count + 1})
        
    return {"message": "Enrolled successfully"}

@api_router.get("/courses/enrolled")
async def get_enrolled_courses(user=Depends(get_current_user)):
    uid = user['uid']
    user_doc = db.collection("users").document(uid).get()
    if not user_doc.exists:
        return []
        
    enrolled_ids = user_doc.to_dict().get("enrolledCourses", [])
    if not enrolled_ids:
        return []
        
    courses = []
    # Firestore 'in' query supports up to 10 items. For MVP, we'll fetch individually or simple loop
    # Optimisation: Fetch all courses and filter in memory if list is small, or multiple queries
    # For MVP, let's just loop (not efficient for prod but works for demo)
    for cid in enrolled_ids:
        doc = db.collection("courses").document(cid).get()
        if doc.exists:
            c = doc.to_dict()
            c['id'] = doc.id
            courses.append(c)
            
    return courses

@api_router.get("/courses/{course_id}/content")
async def get_course_content(course_id: str, user=Depends(get_current_user)):
    # Check if enrolled or teacher/admin
    uid = user['uid']
    user_doc = db.collection("users").document(uid).get()
    user_data = user_doc.to_dict()
    
    course_ref = db.collection("courses").document(course_id)
    course_doc = course_ref.get()
    if not course_doc.exists:
        raise HTTPException(status_code=404, detail="Course not found")
    
    course_data = course_doc.to_dict()
    
    is_teacher = course_data.get('teacherId') == uid
    is_admin = user_data.get('role') == 'admin'
    is_enrolled = course_id in user_data.get('enrolledCourses', [])
    
    if is_teacher or is_admin or is_enrolled:
        # Return full content including Zoom link
        course_data['id'] = course_doc.id
        return course_data
    else:
        raise HTTPException(status_code=403, detail="Not enrolled")

app.include_router(api_router)
