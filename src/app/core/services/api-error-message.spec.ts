import { HttpErrorResponse } from '@angular/common/http';
import { getApiErrorMessage } from './api-error-message';

describe('getApiErrorMessage', () => {
  it('does not expose response details for server errors', () => {
    const error = new HttpErrorResponse({
      status: 500,
      statusText: 'Internal Server Error',
      error: 'Database exception with internal details'
    });

    expect(getApiErrorMessage(error, 'Fallback')).toBe(
      'Ocurrió un error inesperado. Inténtalo nuevamente más tarde.'
    );
  });

  it('uses customer-friendly messages for connection and request failures', () => {
    const connectionError = new HttpErrorResponse({ status: 0 });
    const requestError = new HttpErrorResponse({ status: 403 });

    expect(getApiErrorMessage(connectionError, 'Fallback'))
      .toBe('No pudimos conectar con el servicio. Inténtalo nuevamente en unos minutos.');
    expect(getApiErrorMessage(requestError, 'Fallback'))
      .toBe('No pudimos completar esta solicitud en este momento. Inténtalo más tarde.');
  });

  it('preserves useful client validation messages', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: 'El código de producto no es válido.' }
    });

    expect(getApiErrorMessage(error, 'Fallback')).toBe('El código de producto no es válido.');
  });
});
