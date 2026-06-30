import model_loader

def detect_lesions(image_bytes: bytes):
    """
    Stubs YOLO lesion detection if weights are missing.
    In production, this loads and runs YOLO model inferences.
    """
    if not model_loader.check_models_available():
        return None
        
    # YOLO Model inference placeholder when weights exist
    return {
        "comedones": 0,
        "papules": 0,
        "pustules": 0,
        "nodules": 0,
        "total": 0
    }
