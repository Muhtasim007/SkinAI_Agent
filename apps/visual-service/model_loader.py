import os
import config

def check_models_available() -> bool:
    """
    Verifies if local model weights paths are configured and the files exist.
    """
    yolo_path = config.YOLO_LESION_WEIGHTS_PATH
    edl_path = config.EDL_SEVERITY_WEIGHTS_PATH
    
    if not yolo_path or not edl_path:
        return False
        
    return os.path.exists(yolo_path) and os.path.exists(edl_path)
