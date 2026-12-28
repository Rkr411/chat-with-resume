from langchain_core.documents import Document
from upstash_vector import Index

from app.config import get_settings
from app.rag.embeddings import get_embeddings


def _get_index() -> Index:
    settings = get_settings()
    return Index(
        url=settings.upstash_vector_rest_url,
        token=settings.upstash_vector_rest_token.get_secret_value(),
    )


class UpstashVectorStore:
    def __init__(self, index: Index) -> None:
        self._index = index

    def similarity_search(self, query: str, k: int = 4) -> list[Document]:
        query_vector = get_embeddings().embed_query(query)
        results = self._index.query(
            vector=query_vector,
            top_k=k,
            include_metadata=True,
        )
        docs: list[Document] = []
        for match in results:
            meta = dict(match.metadata or {})
            text = str(meta.pop("text", ""))
            docs.append(Document(page_content=text, metadata=meta))
        return docs


def save_chunks(chunks: list[Document]) -> None:
    index = _get_index()
    index.reset()
    if not chunks:
        return

    vectors = get_embeddings().embed_documents([c.page_content for c in chunks])
    payload = [
        (
            f"chunk-{idx}",
            vec,
            {**chunk.metadata, "text": chunk.page_content},
        )
        for idx, (chunk, vec) in enumerate(zip(chunks, vectors))
    ]
    index.upsert(vectors=payload)


def get_vectorstore() -> UpstashVectorStore:
    return UpstashVectorStore(_get_index())
