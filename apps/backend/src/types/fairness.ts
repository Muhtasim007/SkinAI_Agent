export type FairnessMetrics = {
  itaValue: number | null;
  subgroupEce?: Record<string, number>;
  continuousEce?: Array<{
    windowStart: number;
    windowEnd: number;
    ece: number;
  }>;
};
