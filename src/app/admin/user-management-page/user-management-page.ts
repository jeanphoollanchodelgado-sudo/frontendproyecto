import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { UserCreateRequest, UserReference, UserRole, UserStatus, UserUpdateRequest } from '../../core/models/user.models';
import { KeycloakService } from '../../core/services/keycloak.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { UserApiService } from '../../core/services/user-api.service';
import { confirmSaveAction } from '../../shared/confirm-save-action';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';

interface UserFormControls {
  firstName: FormControl<string>;
  surName: FormControl<string>;
  email: FormControl<string>;
  password: FormControl<string>;
  confirmPassword: FormControl<string>;
  role: FormControl<string>;
  status: FormControl<string>;
}

@Component({
  selector: 'app-user-management-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './user-management-page.html',
  styleUrl: './user-management-page.css'
})
export class UserManagementPageComponent implements OnInit {
  private readonly userApi = inject(UserApiService);
  private readonly keycloak = inject(KeycloakService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly users = signal<UserReference[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly changingStatusId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly roleFilter = signal('');
  readonly statusFilter = signal('');
  readonly formVisible = signal(false);
  readonly editingUser = signal<UserReference | null>(null);
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsUser = signal<UserReference | null>(null);

  readonly filteredUsers = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    const role = this.roleFilter();
    const status = this.statusFilter();
    return this.users().filter((user) => {
      const matchesSearch = !search || [
        user.idUser,
        user.firstName,
        user.surName ?? '',
        user.email
      ].join(' ').toLocaleLowerCase().includes(search);
      return matchesSearch
        && (!role || user.role.replace(/^ROLE_/i, '').toUpperCase() === role)
        && (!status || user.status.toUpperCase() === status);
    });
  });
  readonly activeUserCount = computed(() =>
    this.users().filter((user) => normalizeStatus(user.status) === 'ACTIVE').length
  );
  readonly administratorCount = computed(() =>
    this.users().filter((user) => normalizeRole(user.role) === 'ADMIN').length
  );

  readonly userForm = new FormGroup<UserFormControls>({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    surName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email, Validators.maxLength(255)] }),
    password: new FormControl('', { nonNullable: true }),
    confirmPassword: new FormControl('', { nonNullable: true }),
    role: new FormControl('CLIENTE', { nonNullable: true, validators: [Validators.required] }),
    status: new FormControl('ACTIVE', { nonNullable: true, validators: [Validators.required] })
  }, { validators: matchingPasswordsValidator });

  ngOnInit(): void {
    void this.loadUsers();
  }

  async loadUsers(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.users.set(await this.userApi.getUsers());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar los usuarios.'));
    } finally {
      this.loading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  updateRoleFilter(event: Event): void {
    this.roleFilter.set((event.target as HTMLSelectElement).value);
  }

  updateStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  openCreateForm(): void {
    this.editingUser.set(null);
    this.formError.set(null);
    this.userForm.controls.role.enable();
    this.setPasswordValidators(true);
    this.userForm.reset({
      firstName: '',
      surName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'CLIENTE',
      status: 'ACTIVE'
    });
    this.formVisible.set(true);
  }

  openEditForm(user: UserReference): void {
    this.editingUser.set(user);
    this.formError.set(null);
    if (this.isCurrentUser(user)) {
      this.userForm.controls.role.disable();
    } else {
      this.userForm.controls.role.enable();
    }
    this.setPasswordValidators(false);
    this.userForm.reset({
      firstName: user.firstName,
      surName: user.surName ?? '',
      email: user.email,
      password: '',
      confirmPassword: '',
      role: normalizeRole(user.role),
      status: normalizeStatus(user.status)
    });
    this.formVisible.set(true);
  }

  closeForm(): void {
    if (this.saving()) return;
    this.formVisible.set(false);
    this.editingUser.set(null);
    this.formError.set(null);
  }

  async saveUser(): Promise<void> {
    this.userForm.markAllAsTouched();
    this.formError.set(null);
    if (this.userForm.invalid) return;

    const value = this.userForm.getRawValue();
    if (!isUserRole(value.role)) {
      this.formError.set('Selecciona un rol válido.');
      return;
    }
    if (!this.editingUser() && !isUserStatus(value.status)) {
      this.formError.set('Selecciona un estado inicial válido.');
      return;
    }

    const editing = this.editingUser();
    if (editing) {
      const request: UserUpdateRequest = {
        firstName: value.firstName.trim(),
        surName: value.surName.trim(),
        email: value.email.trim(),
        role: value.role
      };
      confirmSaveAction(
        this.confirmationService,
        `¿Confirmar los cambios del usuario "${request.email}"?`,
        () => {
          void this.persistUser(
            editing,
            () => this.userApi.updateUser(editing.idUser, request),
            'Usuario actualizado',
            'Los cambios se guardaron correctamente.'
          );
        }
      );
      return;
    }

    const request: UserCreateRequest = {
      firstName: value.firstName.trim(),
      surName: value.surName.trim(),
      email: value.email.trim(),
      password: value.password,
      role: value.role,
      status: value.status as UserStatus
    };
    confirmSaveAction(
      this.confirmationService,
      `¿Confirmar el registro del usuario "${request.email}"?`,
      () => {
        void this.persistUser(
          null,
          () => this.userApi.createUser(request),
          'Usuario registrado',
          'La cuenta se creó correctamente.'
        );
      }
    );
  }

  private async persistUser(
    editing: UserReference | null,
    save: () => Promise<UserReference>,
    successSummary: string,
    successDetail: string
  ): Promise<void> {
    this.saving.set(true);
    try {
      const saved = await save();
      this.users.update((users) => editing
        ? users.map((user) => user.idUser === saved.idUser ? saved : user)
        : [saved, ...users]);
      this.formVisible.set(false);
      this.editingUser.set(null);
      this.messageService.add({
        severity: 'success',
        summary: successSummary,
        detail: successDetail
      });
    } catch (error: unknown) {
      this.formError.set(getApiErrorMessage(error, 'No se pudieron guardar los cambios.'));
    } finally {
      this.saving.set(false);
    }
  }

  async showDetails(user: UserReference): Promise<void> {
    this.detailsUser.set(null);
    this.detailsError.set(null);
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    try {
      this.detailsUser.set(await this.userApi.getUserById(user.idUser));
    } catch (error: unknown) {
      this.detailsError.set(getApiErrorMessage(error, 'No se pudieron cargar los datos de la cuenta.'));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  confirmStatusChange(user: UserReference): void {
    if (this.isCurrentUser(user) || this.changingStatusId()) return;
    const nextStatus: UserStatus = normalizeStatus(user.status) === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const action = nextStatus === 'ACTIVE' ? 'activar' : 'desactivar';
    this.confirmationService.confirm({
      header: `${action[0].toUpperCase()}${action.slice(1)} cuenta`,
      message: `¿Confirmas que deseas ${action} la cuenta de ${this.fullName(user)}?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Confirmar',
      rejectLabel: 'Cancelar',
      accept: () => { void this.changeStatus(user, nextStatus); }
    });
  }

  async changeStatus(user: UserReference, status: UserStatus): Promise<void> {
    this.changingStatusId.set(user.idUser);
    try {
      const updated = await this.userApi.updateUserStatus(user.idUser, status);
      this.users.update((users) => users.map((item) => item.idUser === updated.idUser ? updated : item));
      this.messageService.add({
        severity: 'success',
        summary: status === 'ACTIVE' ? 'Cuenta activada' : 'Cuenta desactivada',
        detail: `${this.fullName(updated)} ahora está ${status === 'ACTIVE' ? 'activa' : 'inactiva'}.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo cambiar el estado',
        detail: getApiErrorMessage(error, 'La cuenta no fue modificada.')
      });
    } finally {
      this.changingStatusId.set(null);
    }
  }

  fullName(user: UserReference): string {
    return `${user.firstName} ${user.surName ?? ''}`.trim();
  }

  shortId(id: string): string {
    return id.length > 10 ? `${id.slice(0, 8)}…` : id;
  }

  roleLabel(role: string): string {
    return normalizeRole(role) === 'ADMIN' ? 'Administrador' : 'Cliente';
  }

  isActive(user: UserReference): boolean {
    return normalizeStatus(user.status) === 'ACTIVE';
  }

  isCurrentUser(user: UserReference): boolean {
    return user.idUser === this.keycloak.getUserId();
  }

  isEditingCurrentUser(): boolean {
    const user = this.editingUser();
    return user !== null && this.isCurrentUser(user);
  }

  private setPasswordValidators(required: boolean): void {
    const validators = required
      ? [Validators.required, Validators.minLength(8), Validators.maxLength(72)]
      : [];
    this.userForm.controls.password.setValidators(validators);
    this.userForm.controls.confirmPassword.setValidators(required ? [Validators.required] : []);
    this.userForm.controls.password.updateValueAndValidity();
    this.userForm.controls.confirmPassword.updateValueAndValidity();
  }
}

function matchingPasswordsValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value as string | undefined;
  const confirmation = control.get('confirmPassword')?.value as string | undefined;
  return password && confirmation && password !== confirmation ? { passwordsMismatch: true } : null;
}

function normalizeRole(role: string): string {
  return role.replace(/^ROLE_/i, '').toUpperCase();
}

function normalizeStatus(status: string): UserStatus {
  return status.toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
}

function isUserRole(role: string): role is UserRole {
  return role === 'ADMIN' || role === 'CLIENTE';
}

function isUserStatus(status: string): status is UserStatus {
  return status === 'ACTIVE' || status === 'INACTIVE';
}
