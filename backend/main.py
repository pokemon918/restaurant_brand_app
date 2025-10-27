from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, Header
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
import os
from dotenv import load_dotenv
from typing import Optional, List
import uuid
from datetime import datetime
import json

from models import User, Brand, Content, Post
from agents import PlannerAgent, DetailerAgent, DesignerAgent, CriticAgent
from database import get_supabase_client

load_dotenv()

app = FastAPI(title="Restaurant Brand App API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Restaurant Brand App API"}

async def get_current_user(
    authorization: str = Header(None),
    supabase: Client = Depends(get_supabase_client)
):
    """Get current user from Supabase JWT token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = authorization.split(" ")[1]
    
    try:
        # Verify the JWT token with Supabase
        user = supabase.auth.get_user(token)
        if not user.user:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        return {
            "id": user.user.id,
            "email": user.user.email,
            "username": user.user.user_metadata.get("username", user.user.email)
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")

# Supabase handles authentication - no custom auth endpoints needed

# Brand management endpoints
@app.post("/brand/create")
async def create_brand(
    brand_prompt: str = Form(None),
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Create or update user's brand definition"""
    try:
        # If no brand_prompt provided, create a default/empty brand
        if not brand_prompt:
            brand_prompt = "No brand description provided yet."
        
        brand_data = {
            "user_id": current_user["id"],
            "brand_prompt": brand_prompt,
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat()
        }
        
        # Check if brand exists for user
        existing_brand = supabase.table("brands").select("*").eq("user_id", current_user["id"]).execute()
        
        if existing_brand.data:
            # Update existing brand
            result = supabase.table("brands").update(brand_data).eq("user_id", current_user["id"]).execute()
        else:
            # Create new brand
            result = supabase.table("brands").insert(brand_data).execute()
        
        return {"message": "Brand created/updated successfully", "brand": result.data[0] if result.data else None}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/brand")
async def get_brand(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Get user's brand definition"""
    try:
        brand_data = supabase.table("brands").select("*").eq("user_id", current_user["id"]).execute()
        
        if brand_data.data:
            return {"brand": brand_data.data[0]}
        else:
            return {"brand": None}
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/brand/check")
async def check_brand_exists(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Check if user has a brand defined (for onboarding flow)"""
    try:
        brand_data = supabase.table("brands").select("id").eq("user_id", current_user["id"]).execute()
        
        return {"has_brand": len(brand_data.data) > 0}
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Content generation endpoints
@app.post("/content/generate")
async def generate_content(
    instructions: str = Form(...),
    images: List[UploadFile] = File(...),
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Generate content using agentic architecture"""
    try:
        # Get user's brand
        brand_data = supabase.table("brands").select("*").eq("user_id", current_user["id"]).execute()
        if not brand_data.data:
            raise HTTPException(status_code=400, detail="No brand defined. Please create a brand first.")
        
        brand = brand_data.data[0]
        
        # Initialize agents
        planner = PlannerAgent()
        detailer = DetailerAgent()
        designer = DesignerAgent()
        critic = CriticAgent()
        
        # Agentic workflow
        # 1. Planner creates content strategy
        content_plan = await planner.create_plan(instructions, brand["brand_prompt"])
        
        # 2. Detailer refines the plan
        detailed_plan = await detailer.refine_plan(content_plan, brand["brand_prompt"])
        
        # 3. Designer creates visual content
        processed_images = []
        for image in images:
            # Process image with brand style
            processed_image_url = await designer.process_image(image, brand["brand_prompt"])
            processed_images.append(processed_image_url)
        
        # 4. Critic reviews and suggests improvements
        final_content = await critic.review_content(detailed_plan, processed_images, brand["brand_prompt"])
        
        # Save generated content
        content_data = {
            "user_id": current_user["id"],
            "instructions": instructions,
            "generated_content": json.dumps(final_content),
            "processed_images": json.dumps(processed_images),
            "created_at": datetime.utcnow().isoformat()
        }
        
        result = supabase.table("content").insert(content_data).execute()
        
        return {
            "message": "Content generated successfully",
            "content": final_content,
            "processed_images": processed_images,
            "content_id": result.data[0]["id"] if result.data else None
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/content/history")
async def get_content_history(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Get user's content generation history"""
    try:
        content_data = supabase.table("content").select("*").eq("user_id", current_user["id"]).order("created_at", desc=True).execute()
        
        return {"content_history": content_data.data}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Recommendations endpoints
@app.get("/recommendations")
async def get_recommendations(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase_client)
):
    """Get content recommendations"""
    try:
        # Get user's brand for personalized recommendations
        brand_data = supabase.table("brands").select("*").eq("user_id", current_user["id"]).execute()
        
        if not brand_data.data:
            # Return generic recommendations if no brand
            recommendations = [
                {
                    "type": "post_idea",
                    "title": "Food Photography Tips",
                    "description": "Capture your dishes in the best light",
                    "category": "photography"
                },
                {
                    "type": "post_idea", 
                    "title": "Behind the Scenes",
                    "description": "Show your kitchen and team in action",
                    "category": "behind_scenes"
                },
                {
                    "type": "post_idea",
                    "title": "Customer Reviews",
                    "description": "Share positive customer feedback",
                    "category": "testimonials"
                }
            ]
        else:
            # Generate personalized recommendations based on brand
            brand = brand_data.data[0]
            recommendations = await generate_personalized_recommendations(brand["brand_prompt"])
        
        return {"recommendations": recommendations}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def generate_personalized_recommendations(brand_prompt: str):
    """Generate personalized recommendations based on brand"""
    # This would integrate with AI to generate brand-specific recommendations
    return [
        {
            "type": "post_idea",
            "title": f"Brand-Aligned Post",
            "description": f"Content that matches your brand: {brand_prompt[:50]}...",
            "category": "brand_aligned"
        }
    ]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
