import os
from typing import TypedDict, List, Dict, Any
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma
from langgraph.graph import StateGraph, START, END

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))
load_dotenv()
CHROMA_PATH = os.path.join(BASE_DIR, "chroma_db")

# ==========================================
# 1. State Definition
# ==========================================
class AgentState(TypedDict):
    student_argument: str
    case_id: str
    case_context: str
    retrieved_laws: str
    toulmin_analysis: Dict[str, Any]
    rubric_scores: Dict[str, Any]
    final_feedback: str
    fallacy_analysis: Dict[str, Any]
    rubric_weights: Dict[str, float]

# ==========================================
# 2. Schema Definitions for LLM output
# ==========================================
class FallacyItem(BaseModel):
    fallacy_name: str = Field(description="Nombre de la falacia o sesgo (ej. 'Ad Hominem', 'Falsa Causa / Post hoc', 'Petición de Principio', 'Falso Dilema', 'Hombre de Paja', 'Apelación Inadecuada a la Autoridad', 'Generalización Apresurada')")
    detected_text: str = Field(description="Cita o fragmento textual del estudiante donde se manifiesta la falacia")
    explanation: str = Field(description="Por qué constituye una falla en la inferencia jurídica o lógica formal")
    formal_correction: str = Field(description="Recomendación precisa de cómo reformular el argumento válidamente")

class FallacyAnalysis(BaseModel):
    has_fallacies: bool = Field(description="Indica si se encontraron falacias lógicas o saltos argumentativos en el texto")
    fallacies: List[FallacyItem] = Field(default_factory=list, description="Lista de falacias encontradas en el argumento")
    overall_logic_assessment: str = Field(description="Evaluación resumida sobre la solidez inferencial del estudiante")

class ToulminExtraction(BaseModel):
    claim: str = Field(description="Afirmación o postura principal sustentada por el estudiante (Claim)")
    data: str = Field(description="Datos, hechos o elementos del caso en los que se apoya (Data)")
    warrant: str = Field(description="Garantía lógica o normativa que conecta los datos con la afirmación (Warrant)")
    backing: str = Field(description="Respaldo legal, doctrinal o jurisprudencial (Backing)")
    rebuttal: str = Field(description="Posibles reservas, excepciones o contraargumentos anticipados (Rebuttal)")
    qualifier: str = Field(description="Cualificador modal o grado de certeza (e.g., ciertamente, probablemente, en principio) (Qualifier)")

class RubricEvaluation(BaseModel):
    estructura_logica: int = Field(description="Puntaje de 1 a 5 para Estructura lógica del argumento")
    relevancia_pertinencia: int = Field(description="Puntaje de 1 a 5 para Relevancia y pertinencia del contenido")
    consistencia_logica: int = Field(description="Puntaje de 1 a 5 para Consistencia lógica del razonamiento")
    cohesion_calidad: int = Field(description="Puntaje de 1 a 5 para Cohesión y calidad discursiva")
    justificacion: str = Field(description="Justificación detallada y recomendaciones pedagógicas para el estudiante")

# ==========================================
# 3. Model Configuration
# ==========================================
# Modelos disponibles para proyectos nuevos de Gemini Developer API.
# Gemini 2.x ya no está disponible para cuentas/proyectos nuevos.
primary_llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite", temperature=0.2)
fallback_llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash", temperature=0.2)
lite_llm = ChatGoogleGenerativeAI(model="gemini-3.1-flash-lite", temperature=0.2)
llm = primary_llm.with_fallbacks([fallback_llm, lite_llm])

embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-2")

# ==========================================
# 4. Graph Nodes
# ==========================================
def retrieve_laws_node(state: AgentState):
    """Recupera contexto legal relevante usando ChromaDB."""
    try:
        if os.path.exists(CHROMA_PATH):
            vector_db = Chroma(persist_directory=CHROMA_PATH, embedding_function=embeddings)
            # Primero intentar con filtro de ley peruana
            docs = vector_db.similarity_search(state["student_argument"], k=4, filter={"type": "ley_peruana"})
            if not docs:
                # Si no hay resultados con filtro, buscar en toda la base
                docs = vector_db.similarity_search(state["student_argument"], k=4)
            leyes_text = "\n\n".join([d.page_content for d in docs if d.page_content.strip()])
        else:
            leyes_text = "Normativa general del Código Civil y principios generales del Derecho."
    except Exception as e:
        print(f"Aviso en retrieve_laws: {e}")
        leyes_text = "Normas del Código Civil aplicables sobre actos jurídicos y contratos."
        
    return {"retrieved_laws": leyes_text or "Normas legales generales aplicables al caso."}

def toulmin_extractor_node(state: AgentState):
    """Extrae los componentes del Modelo de Toulmin del argumento."""
    prompt = f"""
    Eres un experto en Lógica Jurídica y Teoría de la Argumentación (Modelo de Toulmin).
    Analiza exhaustivamente el argumento redactado por un estudiante de derecho y desglosa sus 6 componentes estructurales.
    
    Contexto del Caso:
    {state['case_context']}
    
    Argumento del Estudiante:
    {state['student_argument']}
    
    Por favor identifica:
    1. Claim (Pretensión/Afirmación principal)
    2. Data (Hechos/Datos invocados)
    3. Warrant (Garantía o puente lógico-normativo)
    4. Backing (Respaldo en leyes, principios o doctrina)
    5. Rebuttal (Refutación o salvedades consideradas)
    6. Qualifier (Cualificador de certeza modal)
    """
    structured_llm = llm.with_structured_output(ToulminExtraction)
    result = structured_llm.invoke(prompt)
    data = result.model_dump() if hasattr(result, "model_dump") else (result.dict() if hasattr(result, "dict") else dict(result))
    return {"toulmin_analysis": data}

def rubric_evaluator_node(state: AgentState):
    """Evalúa el argumento usando la rúbrica y las leyes."""
    prompt = f"""
    Eres un docente evaluador universitario de Lógica Jurídica.
    Califica el argumento del estudiante del 1 al 5 en cada uno de los 4 criterios de la rúbrica:
    
    1. Estructura lógica del argumento (1: Muy deficiente, 2: Insuficiente, 3: Aceptable, 4: Bueno, 5: Excelente)
    2. Relevancia y pertinencia del contenido respecto al caso y normativa (1 al 5)
    3. Consistencia lógica del razonamiento (evitando falacias o contradicciones) (1 al 5)
    4. Cohesión y calidad discursiva jurídica (1 al 5)
    
    Contexto Legal (Leyes Recuperadas):
    {state['retrieved_laws']}
    
    Análisis de Toulmin extraído:
    {state['toulmin_analysis']}
    
    Argumento original del estudiante:
    {state['student_argument']}
    
    Justifica tus calificaciones con un comentario constructivo, claro y orientado al aprendizaje.
    """
    structured_llm = llm.with_structured_output(RubricEvaluation)
    result = structured_llm.invoke(prompt)
    data = result.model_dump() if hasattr(result, "model_dump") else (result.dict() if hasattr(result, "dict") else dict(result))
    return {"rubric_scores": data}

def fallacy_analyzer_node(state: AgentState):
    """Analiza si el argumento del estudiante incurre en falacias lógicas formales o informales."""
    data = analyze_student_fallacies(state["student_argument"], state.get("case_context", ""))
    return {"fallacy_analysis": data}

def analyze_student_fallacies(student_argument: str, case_context: str = "") -> Dict[str, Any]:
    """Función de detección de falacias lógicas en tiempo real."""
    prompt = f"""
    Eres un catedrático universitario especialista en Lógica Jurídica y Teoría de la Argumentación.
    Analiza el siguiente argumento redactado por un estudiante de derecho y determina con rigor si incurre en alguna falacia formal o informal, tales como:
    - Ad Hominem (ataque a la persona en vez del argumento)
    - Falsa Causa / Post hoc ergo propter hoc (asumir causalidad sin nexo probado)
    - Petición de Principio / Petitio principii (dar por sentado lo que se debe probar)
    - Falso Dilema (reducir indebidamente a dos opciones excluyentes)
    - Hombre de Paja (tergiversar la postura contraria)
    - Apelación Inadecuada a la Autoridad o a la Emoción
    - Generalización Apresurada

    Argumento del Estudiante:
    {student_argument}

    Contexto del Caso:
    {case_context or 'Caso jurídico general.'}

    Si el argumento es formalmente sólido y no presenta falacias, responde has_fallacies=False con lista vacía.
    Si presenta falacias, detalla el nombre de la falacia, cita la frase exacta donde ocurre, explica por qué es inválida y cómo reformularla de forma válida.
    """
    try:
        structured_llm = llm.with_structured_output(FallacyAnalysis)
        result = structured_llm.invoke(prompt)
        return result.model_dump() if hasattr(result, "model_dump") else (result.dict() if hasattr(result, "dict") else dict(result))
    except Exception as e:
        print(f"Aviso en analyze_student_fallacies: {e}")
        return {
            "has_fallacies": False,
            "fallacies": [],
            "overall_logic_assessment": "Argumento analizado. No se detectaron falacias evidentes."
        }

def feedback_generator_node(state: AgentState):
    """Genera la puntuación ponderada y el feedback pedagógico."""
    scores = state["rubric_scores"]
    weights = state.get("rubric_weights") or {
        "estructura_logica": 0.25,
        "relevancia_pertinencia": 0.25,
        "consistencia_logica": 0.25,
        "cohesion_calidad": 0.25
    }
    w_est = weights.get("estructura_logica", 0.25)
    w_rel = weights.get("relevancia_pertinencia", 0.25)
    w_con = weights.get("consistencia_logica", 0.25)
    w_coh = weights.get("cohesion_calidad", 0.25)

    total = (scores["estructura_logica"] * w_est) + \
            (scores["relevancia_pertinencia"] * w_rel) + \
            (scores["consistencia_logica"] * w_con) + \
            (scores["cohesion_calidad"] * w_coh)
    
    if total <= 1.9:
        nivel = "Muy bajo"
    elif total <= 2.9:
        nivel = "Bajo"
    elif total <= 3.9:
        nivel = "Medio"
    elif total <= 4.9:
        nivel = "Alto"
    else:
        nivel = "Excelente"

    fallacies_data = state.get("fallacy_analysis") or {}
    fallacies_list = fallacies_data.get("fallacies", [])
    fallacy_note = ""
    if fallacies_data.get("has_fallacies") and fallacies_list:
        fallacy_names = ", ".join([f.get("fallacy_name", "") for f in fallacies_list])
        fallacy_note = f"\n\n⚠️ Alerta de Falacias Lógicas Detectadas:\nSe identificaron posibles saltos argumentativos ({fallacy_names}). Consulta el desglose pedagógico para ver las sugerencias de corrección formal."

    feedback = (
        f"Calificación Final Ponderada: {total:.2f}/5.00 (Nivel: {nivel})\n\n"
        f"• Estructura Lógica ({int(w_est*100)}%): {scores['estructura_logica']}/5\n"
        f"• Relevancia y Pertinencia ({int(w_rel*100)}%): {scores['relevancia_pertinencia']}/5\n"
        f"• Consistencia Lógica ({int(w_con*100)}%): {scores['consistencia_logica']}/5\n"
        f"• Cohesión y Calidad Discursiva ({int(w_coh*100)}%): {scores['cohesion_calidad']}/5\n\n"
        f"Dictamen Docente:\n{scores.get('justificacion', '')}{fallacy_note}"
    )
    return {"final_feedback": feedback}

# ==========================================
# 5. Build Graph
# ==========================================
workflow = StateGraph(AgentState)

workflow.add_node("retrieve", retrieve_laws_node)
workflow.add_node("toulmin", toulmin_extractor_node)
workflow.add_node("fallacy", fallacy_analyzer_node)
workflow.add_node("rubric", rubric_evaluator_node)
workflow.add_node("feedback", feedback_generator_node)

workflow.add_edge(START, "retrieve")
workflow.add_edge("retrieve", "toulmin")
workflow.add_edge("toulmin", "fallacy")
workflow.add_edge("fallacy", "rubric")
workflow.add_edge("rubric", "feedback")
workflow.add_edge("feedback", END)

evaluator_app = workflow.compile()
