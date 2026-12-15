export interface UserReference {
  idUser: string;
  firstName: string;
  surName: string | null;
  email: string;
  role: string;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export type UserRole = 'ADMIN' | 'CLIENTE';
export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface UserCreateRequest {
  firstName: string;
  surName: string;
  email: string;
  password: string;
  role: UserRole;
  status: UserStatus;
}

export interface UserUpdateRequest {
  firstName: string;
  surName: string;
  email: string;
  role: UserRole;
}
