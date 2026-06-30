from pydantic import BaseModel
from typing import List, Optional

class LesionCounts(BaseModel):
    comedones: int
    papules: int
    pustules: int
    nodules: int
    total: int

class EvidentialOutput(BaseModel):
    method: str
    alpha: Optional[List[float]] = None
    evidence: Optional[List[float]] = None
    uncertainty: float
    expectedProbabilities: Optional[List[float]] = None

class PredictionResponse(BaseModel):
    success: bool
    modelVersion: Optional[str] = None
    severity: str
    confidence: float
    lesionCounts: Optional[LesionCounts] = None
    evidential: EvidentialOutput
    shouldAbstain: bool
    abstentionReasonCodes: List[str]
    latencyMs: int
    errorCode: Optional[str] = None
    message: Optional[str] = None
