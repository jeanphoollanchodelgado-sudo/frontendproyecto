import { HttpErrorResponse } from '@angular/common/http';

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No pudimos conectar con el servicio. Inténtalo nuevamente en unos minutos.';
    }

    if (error.status === 404) {
      return 'El recurso solicitado no existe.';
    }

    if (error.status === 403) {
      return 'No pudimos completar esta solicitud en este momento. Inténtalo más tarde.';
    }

    if (error.status >= 500) {
      return 'Ocurrió un error inesperado. Inténtalo nuevamente más tarde.';
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (typeof error.error === 'object' && error.error !== null) {
      const body = error.error as Record<string, unknown>;
      const message = body['message'] ?? body['detail'] ?? body['error'];
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }

    return 'No se pudo completar la solicitud. Verifica los datos e inténtalo nuevamente.';
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
