export type EnsembleMeta = {
  winnerId: string;
  winnerModel: string;
  judgeReason: string;
  comparedModels: string[];
  judgeModel: string;
  source?: "ai" | "manual";
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: {
    model?: string;
    provider?: string;
    latencyMs?: number;
    ensemble?: EnsembleMeta;
  };
};

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: string;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export function ok<T>(data: T, meta?: ApiSuccess<T>["meta"]): ApiSuccess<T> {
  return { success: true, data, meta };
}

export function fail(code: string, message: string, details?: string): ApiFailure {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };
}
