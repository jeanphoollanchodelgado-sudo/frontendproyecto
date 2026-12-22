
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { KeycloakService } from '../services/keycloak.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {

  const keycloak = inject(KeycloakService);
  const router = inject(Router);
  const messages = inject(MessageService);

  const backendUrl = resolveBackendUrl(request.url);

  // Solo interceptar peticiones dirigidas a nuestro backend
  if (!backendUrl) {
    return next(request);
  }

  if (backendUrl.pathname === '/api/auth/login'
      || backendUrl.pathname === '/api/auth/register') {
    return next(request);
  }

  const isPublicCatalogRequest = request.method === 'GET'
    && (
      backendUrl.pathname === '/api/product'
      || backendUrl.pathname.startsWith('/api/product/')
      || backendUrl.pathname === '/api/product-variant'
      || backendUrl.pathname.startsWith('/api/product-variant/')
      || backendUrl.pathname === '/api/category'
      || backendUrl.pathname.startsWith('/api/category/')
      || backendUrl.pathname === '/api/brand'
      || backendUrl.pathname.startsWith('/api/brand/')
    );
  const isClientPaymentOrReceiptRequest = backendUrl.pathname.startsWith('/api/payment/me/')
    || backendUrl.pathname === '/api/receipt/me'
    || backendUrl.pathname.startsWith('/api/receipt/me/');

  // Renovar el token antes de enviar la petición
  return from(keycloak.updateToken()).pipe(
    switchMap(token => {

      const outgoingRequest = token
        ? request.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`
            }
          })
        : request;

      return next(outgoingRequest);
    }),

    catchError((error: unknown) => {

      if (error instanceof HttpErrorResponse && error.status === 401) {

        if (!isPublicCatalogRequest && keycloak.authenticated) {
          messages.add({
            severity: 'warn',
            summary: 'Sesión no válida',
            detail: 'No se pudo autenticar tu sesión.'
          });
        }

      } else if (error instanceof HttpErrorResponse && error.status === 403) {
        if (!isClientPaymentOrReceiptRequest) {
          messages.add({
            severity: 'warn',
            summary: 'Acceso denegado',
            detail: 'Tu usuario no tiene permisos para realizar esta operación.'
          });
        }

      }

      return throwError(() => error);
    })
  );
};

function resolveBackendUrl(requestUrl: string): URL | null {

  const baseUrl = environment.apiUrl || globalThis.location.origin;
  const backendBase = new URL(baseUrl, globalThis.location.origin);
  const request = new URL(requestUrl, backendBase);

  if (
    request.origin !== backendBase.origin
    || !request.pathname.startsWith('/api/')
  ) {
    return null;
  }

  return request;
}
