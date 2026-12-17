import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UserReference } from '../../core/models/user.models';
import { KeycloakService } from '../../core/services/keycloak.service';
import { UserApiService } from '../../core/services/user-api.service';
import { UserManagementPageComponent } from './user-management-page';
import { vi } from 'vitest';

const user: UserReference = {
  idUser: 'user-1',
  firstName: 'Jane',
  surName: 'Doe',
  email: 'jane@example.com',
  role: 'ROLE_ADMIN',
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

describe('UserManagementPageComponent', () => {
  let fixture: ComponentFixture<UserManagementPageComponent>;
  let component: UserManagementPageComponent;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let getUserId: ReturnType<typeof vi.fn>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    api = {
      getUsers: vi.fn().mockResolvedValue([user, {
        ...user,
        idUser: 'user-2',
        firstName: 'John',
        email: 'john@example.com',
        role: 'CLIENTE',
        status: 'INACTIVE'
      }]),
      getUserById: vi.fn().mockResolvedValue(user),
      createUser: vi.fn().mockResolvedValue({ ...user, idUser: 'user-3', role: 'CLIENTE' }),
      updateUser: vi.fn().mockResolvedValue(user),
      updateUserStatus: vi.fn().mockResolvedValue({ ...user, status: 'INACTIVE' })
    };
    getUserId = vi.fn().mockReturnValue('current-user');
    confirmations = [];
    addMessage = vi.fn();
    await TestBed.configureTestingModule({
      imports: [UserManagementPageComponent],
      providers: [
        { provide: UserApiService, useValue: api },
        { provide: KeycloakService, useValue: { getUserId } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(UserManagementPageComponent);
    component = fixture.componentInstance;
  });

  it('loads users, computes counts, and combines search and filters', async () => {
    await component.loadUsers();
    expect(component.activeUserCount()).toBe(1);
    expect(component.administratorCount()).toBe(1);
    expect(component.filteredUsers()).toHaveLength(2);

    component.updateRoleFilter({ target: { value: 'ADMIN' } } as unknown as Event);
    expect(component.filteredUsers()).toEqual([user]);
    component.updateStatusFilter({ target: { value: 'INACTIVE' } } as unknown as Event);
    expect(component.filteredUsers()).toEqual([]);
    component.updateStatusFilter({ target: { value: '' } } as unknown as Event);
    component.updateRoleFilter({ target: { value: '' } } as unknown as Event);
    component.updateSearch({ target: { value: 'john@' } } as unknown as Event);
    expect(component.filteredUsers()).toHaveLength(1);
    component.updateSearch({ target: { value: '' } } as unknown as Event);

    expect(component.fullName(user)).toBe('Jane Doe');
    expect(component.shortId('123456789012')).toBe('12345678…');
    expect(component.shortId('short')).toBe('short');
    expect(component.roleLabel('ROLE_ADMIN')).toBe('Administrador');
    expect(component.roleLabel('CLIENTE')).toBe('Cliente');
    expect(component.isActive(user)).toBe(true);
  });

  it('validates creation and creates a user with password confirmation', async () => {
    component.openCreateForm();
    await component.saveUser();
    expect(api['createUser']).not.toHaveBeenCalled();

    component.userForm.setValue({
      firstName: ' Jane ',
      surName: ' Doe ',
      email: 'jane@example.com',
      password: 'password123',
      confirmPassword: 'different',
      role: 'CLIENTE',
      status: 'ACTIVE'
    });
    expect(component.userForm.errors).toEqual({ passwordsMismatch: true });
    await component.saveUser();
    expect(api['createUser']).not.toHaveBeenCalled();

    component.userForm.controls.confirmPassword.setValue('password123');
    await component.saveUser();
    expect(api['createUser']).not.toHaveBeenCalled();
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['createUser']).toHaveBeenCalled());
    expect(api['createUser']).toHaveBeenCalledWith({
      firstName: 'Jane',
      surName: 'Doe',
      email: 'jane@example.com',
      password: 'password123',
      role: 'CLIENTE',
      status: 'ACTIVE'
    });
    expect(component.users()[0].idUser).toBe('user-3');
    expect(component.formVisible()).toBe(false);
  });

  it('updates users and protects the current user role', async () => {
    await component.loadUsers();
    component.openEditForm(user);
    expect(component.isCurrentUser(user)).toBe(false);
    expect(component.isEditingCurrentUser()).toBe(false);
    expect(component.userForm.controls.password.validator).toBeNull();
    expect(component.userForm.controls.role.enabled).toBe(true);

    component.userForm.setValue({
      firstName: 'Jane',
      surName: 'Changed',
      email: 'jane@example.com',
      password: '',
      confirmPassword: '',
      role: 'ADMIN',
      status: 'ACTIVE'
    });
    await component.saveUser();
    expect(api['updateUser']).not.toHaveBeenCalled();
    expect(confirmations[0].message).toContain('Confirmar los cambios del usuario');
    await confirmations[0].accept?.();
    expect(api['updateUser']).toHaveBeenCalledWith('user-1', {
      firstName: 'Jane',
      surName: 'Changed',
      email: 'jane@example.com',
      role: 'ADMIN'
    });

    getUserId.mockReturnValue('user-1');
    component.openEditForm(user);
    expect(component.isCurrentUser(user)).toBe(true);
    expect(component.isEditingCurrentUser()).toBe(true);
    expect(component.userForm.controls.role.disabled).toBe(true);
    component.confirmStatusChange(user);
    expect(confirmations).toHaveLength(1);
  });

  it('handles details, status confirmation, and API errors', async () => {
    await component.showDetails(user);
    expect(component.detailsUser()).toEqual(user);
    api['getUserById'].mockRejectedValueOnce(new Error('details failed'));
    await component.showDetails(user);
    expect(component.detailsError()).toContain('details failed');

    component.confirmStatusChange(user);
    expect(confirmations[0].header).toBe('Desactivar cuenta');
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['updateUserStatus']).toHaveBeenCalledWith('user-1', 'INACTIVE'));
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));

    api['updateUserStatus'].mockRejectedValueOnce(new Error('status failed'));
    await component.changeStatus(user, 'ACTIVE');
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
    expect(component.changingStatusId()).toBeNull();

    api['getUsers'].mockRejectedValueOnce(new Error('users offline'));
    await component.loadUsers();
    expect(component.errorMessage()).toContain('users offline');
  });
});
