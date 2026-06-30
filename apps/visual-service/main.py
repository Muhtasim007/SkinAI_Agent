import time
from fastapi import FastAPI, UploadFile, File, HTTPException
import model_loader
import yolo_lesion_detector
import severity_classifier

app = FastAPI(title="SkinAgent Local Visual Service")

@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_available": model_loader.check_models_available()
    }

@app.post("/predict/acne-severity")
async def predict_acne_severity(image: UploadFile = File(...)):
    start_time = time.time()
    
    # 1. If weights are missing, return MODEL_WEIGHTS_MISSING response
    if not model_loader.check_models_available():
        latency = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "errorCode": "MODEL_WEIGHTS_MISSING",
            "message": "Local visual model weights are not configured.",
            "severity": "UNCERTAIN",
            "confidence": 0.0,
            "evidential": {
                "method": "unavailable",
                "uncertainty": 1.0
            },
            "shouldAbstain": True,
            "abstentionReasonCodes": ["MODEL_UNAVAILABLE"],
            "latencyMs": latency
        }

    try:
        content = await image.read()
        
        # 2. Run lesion detector
        lesions = yolo_lesion_detector.detect_lesions(content)
        
        # 3. Run severity classifier
        severity_result = severity_classifier.classify_severity(content)
        
        latency = int((time.time() - start_time) * 1000)
        
        return {
            "success": True,
            "modelVersion": "local-edl-acne-v0",
            "severity": severity_result["severity"],
            "confidence": severity_result["confidence"],
            "lesionCounts": lesions,
            "evidential": severity_result["evidential"],
            "shouldAbstain": False,
            "abstentionReasonCodes": [],
            "latencyMs": latency
        }
    except Exception as e:
        latency = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "errorCode": "INFERENCE_ERROR",
            "message": f"Inference failed: {str(e)}",
            "severity": "UNCERTAIN",
            "confidence": 0.0,
            "evidential": {
                "method": "unavailable",
                "uncertainty": 1.0
            },
            "shouldAbstain": True,
            "abstentionReasonCodes": ["INFERENCE_FAILED"],
            "latencyMs": latency
        }
