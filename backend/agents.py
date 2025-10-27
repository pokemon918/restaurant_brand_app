import openai
import json
from typing import Dict, List, Any
import asyncio
import httpx
from PIL import Image
import io
import base64

class PlannerAgent:
    """Agent responsible for creating content strategy and planning"""
    
    def __init__(self):
        self.client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    
    async def create_plan(self, instructions: str, brand_prompt: str) -> Dict[str, Any]:
        """Create a content plan based on instructions and brand"""
        try:
            prompt = f"""
            As a content planning expert, create a comprehensive content strategy for a restaurant.
            
            Brand Identity: {brand_prompt}
            User Instructions: {instructions}
            
            Create a plan that includes:
            1. Content themes and topics
            2. Visual style recommendations
            3. Post types (feed posts, stories, reels)
            4. Caption tone and voice
            5. Hashtag strategy
            
            Return as JSON with the following structure:
            {{
                "themes": ["theme1", "theme2"],
                "visual_style": "description",
                "post_types": ["feed", "story", "reel"],
                "tone": "description",
                "hashtag_categories": ["category1", "category2"]
            }}
            """
            
            response = self.client.chat.completions.create(
                model="gpt-4",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7
            )
            
            plan_text = response.choices[0].message.content
            return json.loads(plan_text)
            
        except Exception as e:
            print(f"PlannerAgent error: {e}")
            return {
                "themes": ["food", "atmosphere"],
                "visual_style": "warm and inviting",
                "post_types": ["feed"],
                "tone": "friendly and professional",
                "hashtag_categories": ["food", "restaurant"]
            }

class DetailerAgent:
    """Agent responsible for refining and adding details to the plan"""
    
    def __init__(self):
        self.client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    
    async def refine_plan(self, plan: Dict[str, Any], brand_prompt: str) -> Dict[str, Any]:
        """Refine the content plan with specific details"""
        try:
            prompt = f"""
            Refine this content plan with specific, actionable details for a restaurant:
            
            Original Plan: {json.dumps(plan)}
            Brand Identity: {brand_prompt}
            
            Add specific details for:
            1. Exact post ideas with titles
            2. Specific visual elements to include
            3. Detailed caption templates
            4. Specific hashtags to use
            5. Posting schedule recommendations
            
            Return as JSON with detailed content ideas.
            """
            
            response = self.client.chat.completions.create(
                model="gpt-4",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7
            )
            
            detailed_plan = response.choices[0].message.content
            return json.loads(detailed_plan)
            
        except Exception as e:
            print(f"DetailerAgent error: {e}")
            return {
                **plan,
                "specific_posts": [
                    {
                        "title": "Daily Special",
                        "caption_template": "Today's special: {dish_name} - {description}",
                        "hashtags": ["#dailyspecial", "#fresh", "#local"]
                    }
                ]
            }

class DesignerAgent:
    """Agent responsible for visual content creation and image processing"""
    
    def __init__(self):
        self.client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    
    async def process_image(self, image_file, brand_prompt: str) -> str:
        """Process image to match brand style"""
        try:
            # For now, return a placeholder URL
            # In production, this would use DALL-E or similar for image processing
            return f"https://example.com/processed/{uuid.uuid4()}.jpg"
            
        except Exception as e:
            print(f"DesignerAgent error: {e}")
            return f"https://example.com/processed/{uuid.uuid4()}.jpg"
    
    async def generate_visual_style_guide(self, brand_prompt: str) -> Dict[str, Any]:
        """Generate visual style guidelines"""
        try:
            prompt = f"""
            Create a visual style guide for a restaurant based on this brand identity:
            {brand_prompt}
            
            Include:
            1. Color palette
            2. Typography recommendations
            3. Image composition guidelines
            4. Filter/preset recommendations
            5. Visual elements to include/avoid
            
            Return as JSON.
            """
            
            response = self.client.chat.completions.create(
                model="gpt-4",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7
            )
            
            style_guide = response.choices[0].message.content
            return json.loads(style_guide)
            
        except Exception as e:
            print(f"DesignerAgent style guide error: {e}")
            return {
                "colors": ["#FF6B6B", "#4ECDC4", "#45B7D1"],
                "typography": "Clean, modern sans-serif",
                "composition": "Rule of thirds, natural lighting",
                "filters": "Warm, slightly saturated",
                "elements": ["Food close-ups", "Atmosphere shots", "Team photos"]
            }

class CriticAgent:
    """Agent responsible for reviewing and improving content"""
    
    def __init__(self):
        self.client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    
    async def review_content(self, detailed_plan: Dict[str, Any], processed_images: List[str], brand_prompt: str) -> Dict[str, Any]:
        """Review and finalize content"""
        try:
            prompt = f"""
            Review this content plan and provide final recommendations:
            
            Plan: {json.dumps(detailed_plan)}
            Brand: {brand_prompt}
            Available Images: {len(processed_images)} processed images
            
            Provide:
            1. Final content recommendations
            2. Quality score (1-10)
            3. Improvement suggestions
            4. Ready-to-post content with captions and hashtags
            
            Return as JSON with final content ready for posting.
            """
            
            response = self.client.chat.completions.create(
                model="gpt-4",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7
            )
            
            final_content = response.choices[0].message.content
            return json.loads(final_content)
            
        except Exception as e:
            print(f"CriticAgent error: {e}")
            return {
                "final_posts": [
                    {
                        "title": "Ready to Post",
                        "caption": "Delicious food awaits! #restaurant #food #delicious",
                        "hashtags": ["#restaurant", "#food", "#delicious"],
                        "image_url": processed_images[0] if processed_images else None
                    }
                ],
                "quality_score": 8,
                "improvements": ["Add more specific hashtags", "Include location tags"]
            }

# Import required modules
import os
import uuid
