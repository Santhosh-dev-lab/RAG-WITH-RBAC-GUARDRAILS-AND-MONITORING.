import os
from dotenv import load_dotenv

# Load environment variables before any other imports that might use them
load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from .auth import get_current_user
from .rag.pipeline import RAGPipeline
from .guardrails import InputGuardrail, OutputGuardrail

app = FastAPI(title="Multi-Role Enterprise RAG API")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag_pipeline = RAGPipeline()
input_guardrail = InputGuardrail()
output_guardrail = OutputGuardrail()

@app.get("/health")
def health_check():
    return {"status": "healthy"}
@app.post("/chat/{role}")
async def chat(role: str, query: str, user: dict = Depends(get_current_user)):
    # RBAC Check (Case-insensitive)
    user_role = str(user.get("role", "unknown")).lower()
    target_role = role.lower()
    
    if user_role != target_role and user_role != "admin":
         raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"RBAC_FAIL: Expected '{target_role}', Got '{user_role}' (Original: {user.get('role')})"
        )

    # Input Guardrails
    is_safe = await input_guardrail.check(query)
    if not is_safe:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query failed input guardrails (PII or Injection detected)"
        )

    # RAG Pipeline (Integrated with NeMo Guardrails)
    response = await rag_pipeline.generate(query, role)
    
    # Output Guardrails
    cleaned_response = await output_guardrail.scrub(response)
    
    return {"response": cleaned_response}
