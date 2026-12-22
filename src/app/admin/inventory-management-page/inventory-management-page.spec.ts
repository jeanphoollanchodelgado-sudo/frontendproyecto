import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ProductVariant } from '../../core/models/product-variant.models';
import { StockMovement } from '../../core/models/stock-movement.models';
import { UserReference } from '../../core/models/user.models';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { StockMovementApiService } from '../../core/services/stock-movement-api.service';
import { UserApiService } from '../../core/services/user-api.service';
import { InventoryManagementPageComponent } from './inventory-management-page';
import { vi } from 'vitest';

const variant: ProductVariant = {
  idProductVariant: 'variant-1',
  idProduct: 'product-1',
  productName: 'Runner',
  size: 38,
  color: 'Black',
  barcode: null,
  stock: 5,
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

const user: UserReference = {
  idUser: 'user-1',
  firstName: 'Jane',
  surName: null,
  email: 'jane@example.com',
  role: 'ADMIN',
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

const movement: StockMovement = {
  idStockMovement: 'movement-1',
  idProductVariant: 'variant-1',
  productName: 'Runner',
  size: 38,
  color: 'Black',
  idUser: 'user-1',
  idOrder: null,
  movementType: 'ENTRY',
  quantity: 3,
  description: null,
  movementDate: null,
  createdAt: null,
  updatedAt: null
};

describe('InventoryManagementPageComponent', () => {
  let fixture: ComponentFixture<InventoryManagementPageComponent>;
  let component: InventoryManagementPageComponent;
  let getVariants: ReturnType<typeof vi.fn>;
  let getUsers: ReturnType<typeof vi.fn>;
  let createMovement: ReturnType<typeof vi.fn>;
  let addMessage: ReturnType<typeof vi.fn>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;

  beforeEach(async () => {
    getVariants = vi.fn().mockResolvedValue([variant]);
    getUsers = vi.fn().mockResolvedValue([user]);
    createMovement = vi.fn().mockResolvedValue(movement);
    addMessage = vi.fn();
    confirmations = [];
    await TestBed.configureTestingModule({
      imports: [InventoryManagementPageComponent],
      providers: [
        provideRouter([]),
        { provide: ProductVariantApiService, useValue: { getVariants } },
        { provide: UserApiService, useValue: { getUsers } },
        { provide: StockMovementApiService, useValue: { createMovement } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(InventoryManagementPageComponent);
    component = fixture.componentInstance;
  });

  it('loads inventory and user references and filters variants', async () => {
    await Promise.all([component.loadInventory(), component.loadUsers()]);

    expect(component.canRegisterMovement()).toBe(true);
    expect(component.variantOptions()[0].label).toContain('Runner');
    expect(component.userOptions()[0].label).toContain('jane@example.com');
    component.updateSearch({ target: { value: '38' } } as unknown as Event);
    expect(component.filteredVariants()).toEqual([variant]);
    component.updateSearch({ target: { value: 'missing' } } as unknown as Event);
    expect(component.filteredVariants()).toEqual([]);
    component.updateSearch({ target: { value: '' } } as unknown as Event);
    expect(component.filteredVariants()).toEqual([variant]);
  });

  it('validates quantities and submits stock movements', async () => {
    await Promise.all([component.loadInventory(), component.loadUsers()]);
    component.openMovementForm(variant);
    expect(component.movementFormVisible()).toBe(true);
    expect(component.movementForm.controls.idProductVariant.value).toBe('variant-1');
    expect(component.quantityLabel).toBe('Cantidad');

    component.movementForm.controls.movementType.setValue('ADJUSTMENT');
    expect(component.quantityLabel).toBe('Stock final');
    component.movementForm.controls.idUser.setValue('user-1');
    component.movementForm.controls.quantity.setValue(0);
    await component.saveMovement();
    expect(createMovement).not.toHaveBeenCalled();

    component.movementForm.controls.quantity.setValue(4);
    component.movementForm.controls.description.setValue(' restock ');
    await component.saveMovement();
    expect(createMovement).not.toHaveBeenCalled();
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(createMovement).toHaveBeenCalled());
    expect(createMovement).toHaveBeenCalledWith({
      idProductVariant: 'variant-1',
      idUser: 'user-1',
      movementType: 'ADJUSTMENT',
      quantity: 4,
      description: 'restock'
    });
    await vi.waitFor(() =>
      expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }))
    );
    expect(component.movementFormVisible()).toBe(false);
    await vi.waitFor(() => expect(getVariants).toHaveBeenCalledTimes(2));
  });

  it('blocks unavailable references, handles errors, and maps status values', async () => {
    component.openMovementForm();
    expect(component.movementFormVisible()).toBe(false);

    getVariants.mockRejectedValueOnce(new Error('inventory offline'));
    getUsers.mockRejectedValueOnce(new Error('users offline'));
    await Promise.all([component.loadInventory(), component.loadUsers()]);
    expect(component.inventoryError()).toContain('inventory offline');
    expect(component.usersError()).toContain('users offline');
    expect(component.canRegisterMovement()).toBe(false);

    component.saving.set(true);
    component.movementFormVisible.set(true);
    component.closeMovementForm();
    expect(component.movementFormVisible()).toBe(true);
    component.saving.set(false);
    component.closeMovementForm();
    expect(component.movementFormVisible()).toBe(false);

    component.inventoryError.set(null);
    component.usersError.set(null);
    component.inventoryLoading.set(false);
    component.usersLoading.set(false);
    component.variants.set([variant]);
    component.users.set([user]);
    component.openMovementForm();
    component.movementForm.setValue({
      idProductVariant: 'variant-1',
      idUser: 'user-1',
      movementType: 'ENTRY',
      quantity: 2,
      description: ''
    });
    createMovement.mockRejectedValueOnce(new Error('movement failed'));
    await component.saveMovement();
    confirmations[0].accept?.();
    await vi.waitFor(() =>
      expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    );
    await vi.waitFor(() => expect(component.saving()).toBe(false));

    expect(component.movementTypeLabel('ENTRY')).toBe('Entrada');
    expect(component.movementTypeLabel('EXIT')).toBe('Salida');
    expect(component.movementTypeLabel('ADJUSTMENT')).toBe('Ajuste de stock');
    expect(component.movementTypeLabel('SALE')).toBe('Venta');
    expect(component.movementTypeLabel('OTHER')).toBe('OTHER');
    expect(component.isActive('active')).toBe(true);
    expect(component.isActive('INACTIVE')).toBe(false);
    expect(component.statusLabel(null)).toBe('Sin estado');
    expect(component.statusLabel('active')).toBe('Activo');
  });
});
