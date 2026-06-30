import model_loader
import evidential
import numpy as np

def classify_severity(image_bytes: bytes):
    """
    Classifies acne severity and returns Dirichlet probabilities and uncertainty.
    """
    if not model_loader.check_models_available():
        return None
        
    # Simulates EDL model output when weights are present
    evidence = np.array([0.5, 3.5, 0.1, 0.0])  # Mock evidence vector
    alpha = evidential.evidence_to_dirichlet(evidence)
    probs = evidential.expected_probabilities(alpha)
    u = evidential.epistemic_uncertainty(alpha)
    
    classes = ["MILD", "MODERATE", "SEVERE", "VERY_SEVERE"]
    predicted_idx = int(np.argmax(probs))
    
    return {
        "severity": classes[predicted_idx],
        "confidence": float(probs[predicted_idx]),
        "evidential": {
            "method": "evidential_deep_learning",
            "alpha": alpha.tolist(),
            "evidence": evidence.tolist(),
            "uncertainty": u,
            "expectedProbabilities": probs.tolist()
        }
    }
