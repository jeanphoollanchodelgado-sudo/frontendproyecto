import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  UserCreateRequest,
  UserReference,
  UserStatus,
  UserUpdateRequest
} from '../models/user.models';

const USERS_URL = `${environment.apiUrl}/api/user`;

@Injectable({ providedIn: 'root' })
export class UserApiService {
  private readonly http = inject(HttpClient);

  async getUsers(): Promise<UserReference[]> {
    const users = await firstValueFrom(this.http.get<unknown>(USERS_URL));
    if (!Array.isArray(users) || !users.every(isUserReference)) {
      throw new Error('El backend no devolvió una lista de usuarios válida.');
    }
    return users;
  }

  async searchUsers(search: string, role: string, status: string): Promise<UserReference[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    if (role) params = params.set('role', role);
    if (status) params = params.set('status', status);

    const users = await firstValueFrom(
      this.http.get<unknown>(USERS_URL, { params })
    );
    if (!Array.isArray(users) || !users.every(isUserReference)) {
      throw new Error('El backend no devolvió una lista filtrada de usuarios válida.');
    }
    return users;
  }

  async getUserById(id: string): Promise<UserReference> {
    const user = await firstValueFrom(
      this.http.get<unknown>(`${USERS_URL}/${encodeURIComponent(id)}`)
    );
    if (!isUserReference(user)) {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el usuario.');
    }
    return user;
  }

  async createUser(request: UserCreateRequest): Promise<UserReference> {
    return this.requireUser(await firstValueFrom(
      this.http.post<unknown>(USERS_URL, request)
    ));
  }

  async updateUser(id: string, request: UserUpdateRequest): Promise<UserReference> {
    return this.requireUser(await firstValueFrom(
      this.http.put<unknown>(`${USERS_URL}/${encodeURIComponent(id)}`, request)
    ));
  }

  async updateUserStatus(id: string, status: UserStatus): Promise<UserReference> {
    return this.requireUser(await firstValueFrom(
      this.http.patch<unknown>(`${USERS_URL}/${encodeURIComponent(id)}/status`, { status })
    ));
  }

  private requireUser(value: unknown): UserReference {
    if (!isUserReference(value)) {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el usuario.');
    }
    return value;
  }
}

function isUserReference(value: unknown): value is UserReference {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return typeof user['idUser'] === 'string'
    && typeof user['firstName'] === 'string'
    && (typeof user['surName'] === 'string' || user['surName'] === null)
    && typeof user['email'] === 'string'
    && typeof user['role'] === 'string'
    && typeof user['status'] === 'string'
    && (typeof user['createdAt'] === 'string' || user['createdAt'] === null)
    && (typeof user['updatedAt'] === 'string' || user['updatedAt'] === null);
}
