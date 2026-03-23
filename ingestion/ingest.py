import os
import argparse
from typing import List
from unstructured.partition.auto import partition
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from qdrant_client import QdrantClient
from qdrant_client.http import models
from dotenv import load_dotenv

load_dotenv()

# Configuration
QDRANT_URL = os.getenv("QDRANT_URL")
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

class DocumentIngestor:
    def __init__(self, role: str):
        self.role = role
        self.embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
        self.client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY)
        self.collection_name = f"{role}_collection"
        self._ensure_collection()

    def _ensure_collection(self):
        collections = self.client.get_collections().collections
        exists = any(c.name == self.collection_name for c in collections)
        if not exists:
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE),
            )

    def process_file(self, file_path: str):
        print(f"Processing {file_path}...")
        elements = partition(filename=file_path)
        text = "\n".join([str(e) for e in elements])
        
        splitter = RecursiveCharacterTextSplitter(chunk_size=512, chunk_overlap=50)
        chunks = splitter.split_text(text)
        
        points = []
        for i, chunk in enumerate(chunks):
            vector = self.embeddings.embed_query(chunk)
            points.append(models.PointStruct(
                id=abs(hash(f"{file_path}_{i}")),
                vector=vector,
                payload={
                    "text": chunk,
                    "source": file_path,
                    "role": self.role,
                    "filename": os.path.basename(file_path)
                }
            ))
        
        self.client.upsert(
            collection_name=self.collection_name,
            points=points
        )
        print(f"Successfully ingested {len(chunks)} chunks into {self.collection_name}")

def main():
    parser = argparse.ArgumentParser(description="Ingest documents into Qdrant")
    parser.add_argument("--folder", required=True, help="Folder path to ingest")
    parser.add_argument("--role", required=True, choices=["finance", "hr", "marketing"], help="Role/Namespace")
    args = parser.parse_args()

    ingestor = DocumentIngestor(args.role)
    
    for root, _, files in os.walk(args.folder):
        for file in files:
            file_path = os.path.join(root, file)
            try:
                ingestor.process_file(file_path)
            except Exception as e:
                print(f"Error processing {file_path}: {e}")

if __name__ == "__main__":
    main()
