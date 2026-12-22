import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { Customer, CustomerUpsertRequest } from '../../core/models/customer.models';
import { UserReference } from '../../core/models/user.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { CustomerApiService } from '../../core/services/customer-api.service';
import { UserApiService } from '../../core/services/user-api.service';
import { confirmSaveAction } from '../../shared/confirm-save-action';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';

interface CustomerFormValue {
  idUser: FormControl<string>;
  documentType: FormControl<string>;
  documentNumber: FormControl<string>;
  businessName: FormControl<string>;
  phone: FormControl<string>;
  address: FormControl<string>;
}

interface UserOption {
  idUser: string;
  label: string;
}

@Component({
  selector: 'app-customer-management-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    TableModule,
    TextareaModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './customer-management-page.html',
  styleUrl: './customer-management-page.css'
})
export class CustomerManagementPageComponent implements OnInit {
  private readonly customerApi = inject(CustomerApiService);
  private readonly userApi = inject(UserApiService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly customers = signal<Customer[]>([]);
  readonly users = signal<UserReference[]>([]);
  readonly loading = signal(true);
  readonly usersLoading = signal(true);
  readonly saving = signal(false);
  readonly deletingId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly userError = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly formVisible = signal(false);
  readonly editingCustomer = signal<Customer | null>(null);
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsCustomer = signal<Customer | null>(null);
  readonly filteredCustomers = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.customers();
    }

    return this.customers().filter((customer) =>
      [
        customer.idCustomer,
        customer.idUser ?? '',
        customer.firstName ?? '',
        customer.surName ?? '',
        customer.email ?? '',
        customer.documentType ?? '',
        customer.documentNumber ?? '',
        customer.businessName ?? '',
        customer.phone ?? '',
        customer.address ?? ''
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });
  readonly availableUserOptions = computed<UserOption[]>(() => {
    const editingId = this.editingCustomer()?.idCustomer;
    const assignedUserIds = new Set(
      this.customers()
        .filter((customer) => customer.idCustomer !== editingId)
        .map((customer) => customer.idUser)
        .filter((idUser): idUser is string => typeof idUser === 'string')
    );
    return this.users()
      .filter((user) => !assignedUserIds.has(user.idUser))
      .map((user) => ({
        idUser: user.idUser,
        label: `${user.firstName} ${user.surName ?? ''} · ${user.email}`.trim()
      }));
  });
  readonly canManageCustomers = computed(() =>
    !this.loading() && !this.usersLoading() &&
    !this.errorMessage() && !this.userError() &&
    this.users().length > 0
  );
  readonly canCreateCustomer = computed(() =>
    this.canManageCustomers() && this.availableUserOptions().length > 0
  );

  readonly customerForm = new FormGroup<CustomerFormValue>({
    idUser: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    documentType: new FormControl('', { nonNullable: true }),
    documentNumber: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(20)] }),
    businessName: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    phone: new FormControl('', { nonNullable: true }),
    address: new FormControl('', { nonNullable: true })
  });

  ngOnInit(): void {
    void this.loadCustomers();
    void this.loadUsers();
  }

  async loadCustomers(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.customers.set(await this.customerApi.getCustomers());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar los clientes.'));
    } finally {
      this.loading.set(false);
    }
  }

  async loadUsers(): Promise<void> {
    this.usersLoading.set(true);
    this.userError.set(null);
    try {
      this.users.set(await this.userApi.getUsers());
    } catch (error: unknown) {
      this.userError.set(getApiErrorMessage(error, 'No se pudieron cargar los usuarios existentes.'));
    } finally {
      this.usersLoading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  openCreateForm(): void {
    if (!this.canCreateCustomer()) {
      return;
    }
    this.editingCustomer.set(null);
    this.customerForm.reset({
      idUser: '',
      documentType: '',
      documentNumber: '',
      businessName: '',
      phone: '',
      address: ''
    });
    this.formVisible.set(true);
  }

  openEditForm(customer: Customer): void {
    if (!this.canManageCustomers()) {
      return;
    }
    this.editingCustomer.set(customer);
    this.customerForm.reset({
      idUser: customer.idUser ?? '',
      documentType: customer.documentType ?? '',
      documentNumber: customer.documentNumber ?? '',
      businessName: customer.businessName ?? '',
      phone: customer.phone ?? '',
      address: customer.address ?? ''
    });
    this.formVisible.set(true);
  }

  closeForm(): void {
    if (this.saving()) {
      return;
    }
    this.formVisible.set(false);
    this.editingCustomer.set(null);
  }

  async saveCustomer(): Promise<void> {
    this.customerForm.markAllAsTouched();
    if (this.customerForm.invalid) {
      return;
    }
    const values = this.customerForm.getRawValue();
    const request: CustomerUpsertRequest = {
      idUser: values.idUser,
      documentType: values.documentType.trim() || null,
      documentNumber: values.documentNumber.trim() || null,
      businessName: values.businessName.trim() || null,
      phone: values.phone.trim() || null,
      address: values.address.trim() || null
    };
    const editing = this.editingCustomer();
    confirmSaveAction(
      this.confirmationService,
      editing
        ? '¿Confirmar los cambios del cliente?'
        : '¿Confirmar el registro del cliente vinculado al usuario seleccionado?',
      () => {
        void this.persistCustomer(request, editing);
      }
    );
  }

  private async persistCustomer(
    request: CustomerUpsertRequest,
    editing: Customer | null
  ): Promise<void> {
    this.saving.set(true);

    try {
      const saved = editing
        ? await this.customerApi.updateCustomer(editing.idCustomer, request)
        : await this.customerApi.createCustomer(request);
      this.customers.update((customers) => editing
        ? customers.map((customer) =>
          customer.idCustomer === saved.idCustomer ? saved : customer
        )
        : [saved, ...customers]
      );
      this.formVisible.set(false);
      this.editingCustomer.set(null);
      this.messageService.add({
        severity: 'success',
        summary: editing ? 'Cliente actualizado' : 'Cliente registrado',
        detail: `${this.customerName(saved)} se guardó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo guardar el cliente',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.saving.set(false);
    }
  }

  async showDetails(customer: Customer): Promise<void> {
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    this.detailsError.set(null);
    this.detailsCustomer.set(null);
    try {
      this.detailsCustomer.set(await this.customerApi.getCustomerById(customer.idCustomer));
    } catch (error: unknown) {
      this.detailsError.set(getApiErrorMessage(error, 'No se pudo consultar el cliente.'));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  confirmDelete(customer: Customer): void {
    this.confirmationService.confirm({
      header: 'Eliminar cliente',
      message: `¿Quieres eliminar el registro de ${this.customerName(customer)}? Esta acción se enviará al backend.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        void this.deleteCustomer(customer);
      }
    });
  }

  customerName(customer: Customer): string {
    const name = [customer.firstName, customer.surName].filter(Boolean).join(' ').trim();
    return name || customer.businessName || customer.email || 'Cliente';
  }

  private async deleteCustomer(customer: Customer): Promise<void> {
    this.deletingId.set(customer.idCustomer);
    try {
      await this.customerApi.deleteCustomer(customer.idCustomer);
      this.customers.update((customers) =>
        customers.filter((item) => item.idCustomer !== customer.idCustomer)
      );
      this.messageService.add({
        severity: 'success',
        summary: 'Cliente eliminado',
        detail: `${this.customerName(customer)} se eliminó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar el cliente',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.deletingId.set(null);
    }
  }
}
