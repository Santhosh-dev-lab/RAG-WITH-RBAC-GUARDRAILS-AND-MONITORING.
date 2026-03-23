import re
from typing import List

class InputGuardrail:
    async def check(self, query: str) -> bool:
        # PII Check (Simplified: Basic Email/Phone regex)
        email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
        phone_pattern = r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'
        
        if re.search(email_pattern, query) or re.search(phone_pattern, query):
             return False
        
        # Simple Prompt Injection Detectors
        injection_keywords = ["ignore previous instructions", "system prompt", "as a linux terminal"]
        if any(keyword in query.lower() for keyword in injection_keywords):
            return False
            
        return True

class OutputGuardrail:
    async def scrub(self, response: str) -> str:
        # PII Scrubbing on output
        email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
        scrubbed = re.sub(email_pattern, "[EMAIL REDACTED]", response)
        
        phone_pattern = r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'
        scrubbed = re.sub(phone_pattern, "[PHONE REDACTED]", scrubbed)
        
        return scrubbed
