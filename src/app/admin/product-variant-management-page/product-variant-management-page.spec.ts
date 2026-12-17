import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { ProductVariantManagementPageComponent } from './product-variant-management-page';

const inactiveVariant: ProductVariant = {
  idProductVariant: 'variant-1',
  idProduct: 'product-1',
  productName: 'Calzado de prueba',
  size: 38,
  color: 'Negro',
  barcode: null,
  stock: 7,
  status: 'Inactivo',
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-02T10:00:00Z'
};

const activeVariant = { ...inactiveVariant, status: 'Activo' };
const product: Product = {
  idProduct: 'product-1',
  name: 'Calzado de prueba',
  description: null,
  salePrice: 70,
  imageUrl: null,
  status: 'ACTIVE'
};

describe('ProductVariantManagementPageComponent', () => {
  let fixture: ComponentFixture<ProductVariantManagementPageComponent>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    confirmations = [];
    addMessage = vi.fn();
    api = {
      getVariants: vi.fn().mockResolvedValue([inactiveVariant]),
      getVariantById: vi.fn().mockResolvedValue(inactiveVariant),
      createVariant: vi.fn().mockResolvedValue({ ...inactiveVariant, idProductVariant: 'variant-2' }),
      updateVariant: vi.fn().mockResolvedValue(activeVariant),
      deactivateVariant: vi.fn().mockResolvedValue(undefined),
      activateVariant: vi.fn().mockResolvedValue(activeVariant),
      getProducts: vi.fn().mockResolvedValue([product])
    };

    await TestBed.configureTestingModule({
      imports: [ProductVariantManagementPageComponent],
      providers: [
        { provide: ProductVariantApiService, useValue: api },
        { provide: ProductApiService, useValue: api },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductVariantManagementPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('offers reactivation for an inactive variant and updates it after confirmation', async () => {
    const button: HTMLButtonElement | null = fixture.nativeElement.querySelector('button[title="Reactivar"]');

    expect(button).not.toBeNull();
    button?.click();
    expect(confirmations[0].accept).toBeDefined();

    confirmations[0].accept?.();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api['activateVariant']).toHaveBeenCalledWith(inactiveVariant.idProductVariant);
    expect(fixture.componentInstance.variants()).toEqual([activeVariant]);
    expect(fixture.nativeElement.querySelector('button[title="Reactivar"]')).toBeNull();
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({
      severity: 'success',
      summary: 'Variante reactivada'
    }));
  });

  it('loads variants and products, filters, and saves new and edited variants', async () => {
    const component = fixture.componentInstance;
    await Promise.all([component.loadVariants(), component.loadProducts()]);
    expect(component.canManageVariants()).toBe(true);

    component.updateSearch({ target: { value: '38' } } as unknown as Event);
    expect(component.filteredVariants()).toEqual([inactiveVariant]);
    component.updateSearch({ target: { value: 'missing' } } as unknown as Event);
    expect(component.filteredVariants()).toEqual([]);
    component.updateSearch({ target: { value: '' } } as unknown as Event);

    component.openCreateForm();
    await component.saveVariant();
    expect(api['createVariant']).not.toHaveBeenCalled();
    component.variantForm.setValue({
      idProduct: 'product-1',
      size: 39,
      color: ' Blue ',
      barcode: ' '
    });
    await component.saveVariant();
    expect(api['createVariant']).not.toHaveBeenCalled();
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['createVariant']).toHaveBeenCalled());
    expect(api['createVariant']).toHaveBeenCalledWith({
      idProduct: 'product-1',
      size: 39,
      color: 'Blue',
      barcode: null
    });

    component.openEditForm(inactiveVariant);
    component.variantForm.controls.size.setValue(40);
    await component.saveVariant();
    expect(api['updateVariant']).not.toHaveBeenCalled();
    expect(confirmations[1].message).toContain('Confirmar los cambios de la variante');
    await confirmations[1].accept?.();
    expect(api['updateVariant']).toHaveBeenCalledWith('variant-1', expect.objectContaining({ size: 40 }));
    expect(component.saving()).toBe(false);
  });

  it('shows detail and handles variant and product load failures', async () => {
    const component = fixture.componentInstance;
    await component.showDetails(inactiveVariant);
    expect(api['getVariantById']).toHaveBeenCalledWith('variant-1');
    expect(component.detailsVariant()).toEqual(inactiveVariant);

    api['getVariantById'].mockRejectedValueOnce(new Error('details failed'));
    await component.showDetails(inactiveVariant);
    expect(component.detailsError()).toContain('details failed');

    api['getVariants'].mockRejectedValueOnce(new Error('variants offline'));
    api['getProducts'].mockRejectedValueOnce(new Error('products offline'));
    await Promise.all([component.loadVariants(), component.loadProducts()]);
    expect(component.errorMessage()).toContain('variants offline');
    expect(component.productsError()).toContain('products offline');
    expect(component.canManageVariants()).toBe(false);
    component.openCreateForm();
    expect(component.formVisible()).toBe(false);
  });

  it('deactivates, reactivates, and reports status update failures', async () => {
    const component = fixture.componentInstance;
    await Promise.all([component.loadVariants(), component.loadProducts()]);

    component.confirmDeactivate(inactiveVariant);
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['deactivateVariant']).toHaveBeenCalledWith('variant-1'));
    await vi.waitFor(() => expect(addMessage).toHaveBeenCalledWith(
      expect.objectContaining({ summary: 'Variante desactivada' })
    ));

    api['activateVariant'].mockRejectedValueOnce(new Error('activate failed'));
    component.confirmReactivate(inactiveVariant);
    confirmations[1].accept?.();
    await vi.waitFor(() => expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' })));
    expect(component.processingVariantId()).toBeNull();

    expect(component.isInactive('inactive')).toBe(true);
    expect(component.isInactive('Activo')).toBe(false);
    expect(component.statusLabel(null)).toBe('Sin estado');
    expect(component.statusLabel('active')).toBe('Activo');
    expect(component.statusSeverity('active')).toBe('success');
    expect(component.statusSeverity('unknown')).toBe('secondary');
  });
});
