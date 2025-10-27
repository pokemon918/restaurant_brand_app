from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class User(BaseModel):
    id: Optional[int] = None
    username: str
    password_hash: str
    brand_image_url: Optional[str] = None
    created_at: Optional[datetime] = None

class Brand(BaseModel):
    id: Optional[int] = None
    user_id: int
    brand_prompt: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class Content(BaseModel):
    id: Optional[int] = None
    user_id: int
    instructions: str
    generated_content: str  # JSON string
    processed_images: str  # JSON string
    created_at: Optional[datetime] = None

class Post(BaseModel):
    id: Optional[int] = None
    user_id: int
    title: str
    caption: str
    image_url: str
    category: str
    is_saved: bool = False
    created_at: Optional[datetime] = None

class ContentGenerationRequest(BaseModel):
    instructions: str
    images: List[str]  # Base64 encoded images or URLs

class BrandCreationRequest(BaseModel):
    brand_prompt: str
    brand_image: str  # Base64 encoded image

class LoginRequest(BaseModel):
    username: str
    password: str

class RegisterRequest(BaseModel):
    username: str
    password: str
    brand_image: str  # Base64 encoded image

class GeneratedContent(BaseModel):
    title: str
    caption: str
    hashtags: List[str]
    post_type: str
    visual_style: str
    tone: str

class Recommendation(BaseModel):
    type: str
    title: str
    description: str
    category: str
    image_url: Optional[str] = None
