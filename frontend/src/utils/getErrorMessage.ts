import axios from 'axios';

interface ApiErrorBody {
  message?: string;
  details?: unknown;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      return 'Cannot reach the server. Is the backend running?';
    }
    const data = error.response.data;
    if (Array.isArray(data?.details) && data.details.length > 0) {
      return data.details
        .map((d: { message?: string }) => d.message)
        .filter(Boolean)
        .join('. ');
    }
    return data?.message ?? 'Something went wrong';
  }
  return 'Something went wrong';
}