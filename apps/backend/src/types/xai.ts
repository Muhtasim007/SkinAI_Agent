export type XaiMethod = "gradcam" | "gradcamplusplus" | "eigencam";

export type XaiLayer = "last_stage" | "second_last_stage";

export type XaiTargetClass =
  | "predicted"
  | "Mild"
  | "Moderate"
  | "Severe"
  | "Very Severe";

export type XaiGradCamResponse = {
  success: boolean;
  model?: string;
  method?: string;
  methodKey?: string;
  layer?: string;
  imageSize?: number;
  targetClass?: string;
  targetClassIndex?: number;
  predictedClass?: string;
  predictedClassIndex?: number;
  confidence?: number;
  classProbabilities?: Record<string, number>;
  countHead?: {
    topCountBin?: number;
    expectedCountBin?: number;
    countToSeverityDistribution?: Record<string, number>;
  };
  saliencyAvailable?: boolean;
  heatmapPngBase64?: string;
  overlayPngBase64?: string;
  originalPngBase64?: string;
  modelInputPreviewPngBase64?: string;
  limitations?: string[];
  privacy?: {
    rawImageStored?: boolean;
    base64StoredInDatabase?: boolean;
    faceCropStored?: boolean;
    localPathStored?: boolean;
  };
  error?: {
    code: string;
    message: string;
  };
};
