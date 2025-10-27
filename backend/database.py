from supabase import create_client, Client
import os
from typing import Generator

def get_supabase_client() -> Client:
    """Get Supabase client"""
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_ANON_KEY")
    
    if not url or not key:
        raise Exception("Supabase URL and key must be set in environment variables")
    
    return create_client(url, key)

def init_database():
    """Initialize database tables if they don't exist"""
    # This would typically be handled by Supabase migrations
    # For now, we'll assume the tables exist
    pass
