import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CartResponse } from '../models/cart.models';
import { KeycloakService } from './keycloak.service';

const CART_URL = `${environment.apiUrl}/api/cart/me`;

@Injectable({ providedIn: 'root' })
export class CartSessionService {
  private readonly http = inject(HttpClient);
  private readonly keycloak = inject(KeycloakService);
  private readonly cartState = signal<CartResponse | null>(null);
  private readonly ownerId = signal<string | null>(null);

  readonly cart = computed(() => {
    const userId = this.keycloak.getUserId();
    return this.keycloak.hasRole('CLIENTE') && userId === this.ownerId()
      ? this.cartState()
      : null;
  });
  readonly details = computed(() => this.cart()?.details ?? []);
  readonly itemCount = computed(() =>
    this.details().reduce((total, detail) => total + detail.quantity, 0)
  );
  readonly total = computed(() => this.cart()?.total ?? 0);

  static isAvailableStatus(status: string | null): boolean {
    if (status === null || status.trim() === '') {
      return true;
    }

    return ['ACTIVE', 'ACTIVO'].includes(status.trim().toUpperCase());
  }

  async load(): Promise<CartResponse> {
    const userId = this.requireClientUserId();
    const response = await firstValueFrom(
      this.http.get<unknown>(CART_URL)
    );
    return this.storeResponse(response, userId);
  }

  async addItem(idProductVariant: string, quantity: number): Promise<CartResponse> {
    this.validateQuantity(quantity);
    const userId = this.requireClientUserId();
    const response = await firstValueFrom(
      this.http.post<unknown>(`${CART_URL}/details`, { idProductVariant, quantity })
    );
    return this.storeResponse(response, userId);
  }

  async updateQuantity(idCartDetail: string, quantity: number): Promise<CartResponse> {
    this.validateQuantity(quantity);
    const userId = this.requireClientUserId();
    const response = await firstValueFrom(
      this.http.put<unknown>(
        `${CART_URL}/details/${encodeURIComponent(idCartDetail)}`,
        { quantity }
      )
    );
    return this.storeResponse(response, userId);
  }

  async removeItem(idCartDetail: string): Promise<CartResponse> {
    const userId = this.requireClientUserId();
    const response = await firstValueFrom(
      this.http.delete<unknown>(
        `${CART_URL}/details/${encodeURIComponent(idCartDetail)}`
      )
    );
    return this.storeResponse(response, userId);
  }

  async clear(): Promise<CartResponse> {
    const userId = this.requireClientUserId();
    const response = await firstValueFrom(
      this.http.delete<unknown>(`${CART_URL}/details`)
    );
    return this.storeResponse(response, userId);
  }

  reset(): void {
    this.cartState.set(null);
    this.ownerId.set(null);
  }

  private requireClientUserId(): string {
    const userId = this.keycloak.getUserId();
    if (!this.keycloak.authenticated || !this.keycloak.hasRole('CLIENTE') || !userId) {
      throw new Error('Inicia sesión con una cuenta CLIENTE para usar el carrito.');
    }
    return userId;
  }

  private storeResponse(value: unknown, requestUserId: string): CartResponse {
    const userId = this.keycloak.getUserId();
    if (!this.keycloak.hasRole('CLIENTE') || userId !== requestUserId) {
      throw new Error('La sesión cambió mientras se consultaba el carrito.');
    }

    const cart = parseCartResponse(value);
    this.ownerId.set(requestUserId);
    this.cartState.set(cart);
    return cart;
  }

  private validateQuantity(quantity: number): void {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new Error('La cantidad debe ser un número entero mayor que cero.');
    }
  }
}

function parseCartResponse(value: unknown): CartResponse {
  if (
    typeof value !== 'object'
    || value === null
    || typeof (value as Record<string, unknown>)['idCart'] !== 'string'
    || typeof (value as Record<string, unknown>)['total'] !== 'number'
    || !Array.isArray((value as Record<string, unknown>)['details'])
  ) {
    throw new Error('El backend devolvió una respuesta de carrito inválida.');
  }

  const response = value as CartResponse;
  const detailsAreValid = response.details.every((detail) =>
    detail
    && typeof detail.idCartDetail === 'string'
    && typeof detail.idProduct === 'string'
    && typeof detail.idProductVariant === 'string'
    && typeof detail.productName === 'string'
    && typeof detail.quantity === 'number'
    && Number.isInteger(detail.quantity)
    && detail.quantity > 0
    && typeof detail.unitPrice === 'number'
    && typeof detail.subtotal === 'number'
  );
  if (!detailsAreValid) {
    throw new Error('El backend devolvió detalles de carrito inválidos.');
  }
  return response;
}
