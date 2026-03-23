from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import create_client, Client
import os

security = HTTPBearer()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") # This should be the service_role key for backend verification

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

async def get_current_user(token: HTTPAuthorizationCredentials = Depends(security)):
    try:
        # Verify token with Supabase
        user_response = supabase.auth.get_user(token.credentials)
        user = user_response.user
        
        if not user:
            raise HTTPException(status_code=401, detail="Invalid Supabase session")

        # Fetch role from profiles table
        profile_response = supabase.table("profiles").select("role").eq("id", user.id).single().execute()
        role = profile_response.data.get("role", "user") if profile_response.data else "user"

        return {
            "sub": user.id,
            "role": role,
            "email": user.email
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid authentication credentials: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
