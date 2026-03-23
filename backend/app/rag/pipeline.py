import os
from langchain_groq import ChatGroq
from typing import List

class RAGPipeline:
    def __init__(self):
        self.llm = ChatGroq(
            api_key=os.getenv("GROQ_API_KEY"),
            model_name="llama-3.1-70b-versatile"
        )
        self.data_dir = "d:/AI-Project/data"

    async def generate(self, query: str, role: str) -> str:
        # SIMULATION MODE: Read local files instead of Qdrant
        # This is because the environment failed to install unstructured.io wheels
        context = ""
        role_dir = os.path.join(self.data_dir, role)
        
        if os.path.exists(role_dir):
            for file in os.listdir(role_dir):
                if file.endswith(".md"):
                    with open(os.path.join(role_dir, file), "r") as f:
                        context += f.read() + "\n---\n"
        
        if not context:
            context = "No documents found for this department."

        prompt = f"""You are an AI assistant for the {role} department. 
        Use the following context to answer the user's query. 
        If you don't know the answer, say you don't know.
        
        Context:
        {context}
        
        User Query: {query}
        """
        
        response = await self.llm.ainvoke(prompt)
        return response.content
