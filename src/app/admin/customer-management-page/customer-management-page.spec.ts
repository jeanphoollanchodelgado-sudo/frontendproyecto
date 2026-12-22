import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Customer } from '../../core/models/customer.models';
import { UserReference } from '../../core/models/user.models';
import { CustomerApiService } from '../../core/services/customer-api.service';
import { UserApiService } from '../../core/services/user-api.service';
import { CustomerManagementPageComponent } from './customer-management-page';
import { vi } from 'vitest';

const customer: Customer = {
  idCustomer: 'customer-1',
  idUser: 'user-1',
  firstName: 'Jane',
  surName: 'Doe',
  email: 'jane@example.com',
  documentType: 'DNI',
  documentNumber: '12345678',
  businessName: null,
  phone: '999111222',
  address: 'Street 1',
  createdAt: null,
  updatedAt: null
};

const user: UserReference = {
  idUser: 'user-1',
  firstName: 'Jane',
  surName: 'Doe',
  email: 'jane@example.com',
  role: 'CLIENTE',
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

describe('CustomerManagementPageComponent', () => {
  let fixture: ComponentFixture<CustomerManagementPageComponent>;
  let component: CustomerManagementPageComponent;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    api = {
      getCustomers: vi.fn().mockResolvedValue([customer]),
      getCustomerById: vi.fn().mockResolvedValue(customer),
      createCustomer: vi.fn().mockResolvedValue({ ...customer, idCustomer: 'customer-2' }),
      updateCustomer: vi.fn().mockResolvedValue(customer),
      deleteCustomer: vi.fn().mockResolvedValue(undefined),
      getUsers: vi.fn().mockResolvedValue([user, { ...user, idUser: 'user-2', email: 'other@example.com' }])
    };
    confirmations = [];
    addMessage = vi.fn();
    await TestBed.configureTestingModule({
      imports: [CustomerManagementPageComponent],
      providers: [
        { provide: CustomerApiService, useValue: api },
        { provide: UserApiService, useValue: api },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(CustomerManagementPageComponent);
    component = fixture.componentInstance;
  });

  it('loads records and users, filters and excludes already assigned users', async () => {
    await Promise.all([component.loadCustomers(), component.loadUsers()]);

    expect(component.canManageCustomers()).toBe(true);
    expect(component.canCreateCustomer()).toBe(true);
    expect(component.availableUserOptions().map((option) => option.idUser)).toEqual(['user-2']);

    component.updateSearch({ target: { value: 'jane@example.com' } } as unknown as Event);
    expect(component.filteredCustomers()).toEqual([customer]);
    component.updateSearch({ target: { value: 'not found' } } as unknown as Event);
    expect(component.filteredCustomers()).toEqual([]);
    component.updateSearch({ target: { value: ' ' } } as unknown as Event);
    expect(component.filteredCustomers()).toEqual([customer]);
    expect(component.customerName(customer)).toBe('Jane Doe');
    expect(component.customerName({ ...customer, firstName: null, surName: null })).toBe('jane@example.com');
  });

  it('creates and updates customers with trimmed optional values', async () => {
    await Promise.all([component.loadCustomers(), component.loadUsers()]);
    component.openCreateForm();
    component.customerForm.setValue({
      idUser: 'user-2',
      documentType: ' DNI ',
      documentNumber: ' ',
      businessName: ' Store ',
      phone: ' ',
      address: ' Street '
    });

    await component.saveCustomer();

    expect(api['createCustomer']).not.toHaveBeenCalled();
    expect(confirmations[0]).toEqual(expect.objectContaining({
      header: 'Confirmación',
      acceptLabel: 'Aceptar',
      rejectLabel: 'Cancelar'
    }));
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['createCustomer']).toHaveBeenCalled());

    expect(api['createCustomer']).toHaveBeenCalledWith({
      idUser: 'user-2',
      documentType: 'DNI',
      documentNumber: null,
      businessName: 'Store',
      phone: null,
      address: 'Street'
    });
    expect(component.customers()[0].idCustomer).toBe('customer-2');

    component.openEditForm(customer);
    expect(component.availableUserOptions().map((option) => option.idUser)).toEqual(['user-2']);
    component.customerForm.controls.phone.setValue(' 111 ');
    await component.saveCustomer();
    expect(api['updateCustomer']).not.toHaveBeenCalled();
    expect(confirmations[1].message).toContain('Confirmar los cambios del cliente');
    await confirmations[1].accept?.();
    expect(api['updateCustomer']).toHaveBeenCalledWith('customer-1', expect.objectContaining({ phone: '111' }));
    expect(component.customers().map((savedCustomer) => savedCustomer.idCustomer))
      .toEqual(['customer-2', 'customer-1']);
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));
  });

  it('handles invalid and failed saves, details, and deletion', async () => {
    await Promise.all([component.loadCustomers(), component.loadUsers()]);
    component.openCreateForm();
    await component.saveCustomer();
    expect(api['createCustomer']).not.toHaveBeenCalled();

    component.customerForm.controls.idUser.setValue('user-2');
    api['createCustomer'].mockRejectedValueOnce(new Error('save failed'));
    await component.saveCustomer();
    confirmations[0].accept?.();
    await vi.waitFor(() =>
      expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    );

    await component.showDetails(customer);
    expect(component.detailsCustomer()).toEqual(customer);
    api['getCustomerById'].mockRejectedValueOnce(new Error('details failed'));
    await component.showDetails(customer);
    expect(component.detailsError()).toContain('details failed');

    component.confirmDelete(customer);
    confirmations[1].accept?.();
    await vi.waitFor(() => expect(api['deleteCustomer']).toHaveBeenCalledWith('customer-1'));
    expect(component.customers()).toEqual([]);
    expect(component.deletingId()).toBeNull();
  });

  it('keeps form closing disabled while saving and reports load and delete errors', async () => {
    api['getCustomers'].mockRejectedValueOnce(new Error('customers offline'));
    api['getUsers'].mockRejectedValueOnce(new Error('users offline'));
    await Promise.all([component.loadCustomers(), component.loadUsers()]);
    expect(component.errorMessage()).toContain('customers offline');
    expect(component.userError()).toContain('users offline');
    expect(component.canManageCustomers()).toBe(false);
    component.openCreateForm();
    expect(component.formVisible()).toBe(false);

    component.saving.set(true);
    component.closeForm();
    expect(component.formVisible()).toBe(false);
    component.saving.set(false);

    api['deleteCustomer'].mockRejectedValueOnce(new Error('delete failed'));
    component.confirmDelete(customer);
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' })));
  });
});
