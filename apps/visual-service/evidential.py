import numpy as np

def evidence_to_dirichlet(evidence: np.ndarray) -> np.ndarray:
    """
    Computes Dirichlet parameters alpha from non-negative evidence.
    alpha_k = evidence_k + 1
    """
    evidence = np.clip(evidence, 0, None)
    return evidence + 1.0

def expected_probabilities(alpha: np.ndarray) -> np.ndarray:
    """
    Computes expected probabilities for each class.
    p_k = alpha_k / S, where S is Dirichlet strength (sum of alpha_k)
    """
    S = np.sum(alpha)
    if S <= 0:
        return np.ones_like(alpha) / len(alpha)
    return alpha / S

def epistemic_uncertainty(alpha: np.ndarray) -> float:
    """
    Computes epistemic (model) uncertainty.
    u = K / S, where K is number of classes
    """
    K = len(alpha)
    S = np.sum(alpha)
    if S <= 0:
        return 1.0
    return float(K / S)

def should_abstain(uncertainty: float, threshold: float, confidence: float, min_confidence: float) -> bool:
    """
    Returns True if uncertainty exceeds threshold or confidence falls below min_confidence.
    """
    if uncertainty >= threshold:
        return True
    if confidence < min_confidence:
        return True
    return False
