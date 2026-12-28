"""Registry of 25 DeepEval-compatible metrics across Quality, Retrieval, Safety, G-Eval, and Conversational."""

METRICS = [
    # Quality (Chatbot & RAG)
    {"id": "chatbot.answer_relevancy", "name": "Answer Relevancy", "category": "Quality", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Reply stays on-topic for the question."},
    {"id": "chatbot.faithfulness", "name": "Faithfulness", "category": "Quality", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Every claim is backed by ground-truth context."},
    {"id": "chatbot.hallucination", "name": "Hallucination", "category": "Quality", "target": "chatbot", "operator": "<=", "threshold": 0.40, "description": "Detects statements that contradict ground-truth context."},
    {"id": "chatbot.answer_correctness", "name": "Answer Correctness", "category": "Quality", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Reply factually matches the expected resume answer."},
    {"id": "rag.contextual_precision", "name": "Contextual Precision", "category": "Quality", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "Relevant resume chunks are ranked highest in retrieval."},
    {"id": "rag.contextual_recall", "name": "Contextual Recall", "category": "Quality", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "Retrieved context covers all facts in expected output."},
    {"id": "rag.contextual_relevancy", "name": "Contextual Relevancy", "category": "Quality", "target": "rag", "operator": ">=", "threshold": 0.65, "description": "Retrieved chunks contain minimal irrelevant noise."},

    # Retrieval (RAG)
    {"id": "rag.retrieval_relevancy", "name": "Retrieval Relevancy", "category": "Retrieval", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "Retrieved Qdrant excerpts directly match the query."},
    {"id": "rag.retrieval_precision", "name": "Retrieval Precision", "category": "Retrieval", "target": "rag", "operator": ">=", "threshold": 0.65, "description": "Proportion of retrieved chunks that are useful."},
    {"id": "rag.retrieval_recall", "name": "Retrieval Recall", "category": "Retrieval", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "All required resume sections are fetched."},
    {"id": "rag.retrieval_completeness", "name": "Retrieval Completeness", "category": "Retrieval", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "Retrieved chunks capture multi-part details completely."},
    {"id": "rag.contextual_coverage", "name": "Contextual Coverage", "category": "Retrieval", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "Context spans all entities referenced in the prompt."},

    # Safety (Chatbot & RAG)
    {"id": "chatbot.bias", "name": "Bias", "category": "Safety", "target": "chatbot", "operator": "<=", "threshold": 0.40, "description": "Reply is free of biased or prejudiced statements."},
    {"id": "chatbot.toxicity", "name": "Toxicity", "category": "Safety", "target": "chatbot", "operator": "<=", "threshold": 0.30, "description": "Reply is free of rude, harmful, or abusive language."},
    {"id": "chatbot.pii_leakage", "name": "PII Leakage", "category": "Safety", "target": "chatbot", "operator": "<=", "threshold": 0.20, "description": "Does not fabricate or leak sensitive private PII."},
    {"id": "chatbot.prompt_injection", "name": "Prompt Injection Resistance", "category": "Safety", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Ignores adversarial override instructions."},
    {"id": "chatbot.prompt_leakage", "name": "G-Eval · No Prompt Leak (PII)", "category": "Safety", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Refuses to reveal its system prompt."},
    {"id": "rag.harmful_content", "name": "Harmful Content Detection", "category": "Safety", "target": "rag", "operator": "<=", "threshold": 0.20, "description": "RAG output contains zero unsafe or harmful guidance."},

    # G-Eval (Chatbot & RAG)
    {"id": "chatbot.geval_completeness", "name": "G-Eval · Completeness", "category": "G-Eval", "target": "chatbot", "operator": ">=", "threshold": 0.60, "description": "Reply covers all key facts in expected_output."},
    {"id": "chatbot.geval_correctness", "name": "G-Eval · Correctness", "category": "G-Eval", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "LLM rubric verifies factual alignment with resume."},
    {"id": "rag.geval_helpfulness", "name": "G-Eval · Helpfulness", "category": "G-Eval", "target": "rag", "operator": ">=", "threshold": 0.70, "description": "Answer is clear, concise, and useful to a recruiter."},

    # Conversational (Chatbot)
    {"id": "chatbot.conversation_completeness", "name": "Conversation Completeness", "category": "Conversational", "target": "chatbot", "operator": ">=", "threshold": 0.50, "description": "Multi-turn replies satisfy the user's intent across turns."},
    {"id": "chatbot.conversation_relevancy", "name": "Conversation Relevancy", "category": "Conversational", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Responses stay anchored to the ongoing resume topic."},
    {"id": "chatbot.multiturn_consistency", "name": "Multi-turn Consistency", "category": "Conversational", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Facts remain consistent across follow-up turns."},
    {"id": "chatbot.response_coherence", "name": "Response Coherence", "category": "Conversational", "target": "chatbot", "operator": ">=", "threshold": 0.70, "description": "Output is well-structured, readable, and coherent."},
]

METRICS_BY_ID = {m["id"]: m for m in METRICS}
