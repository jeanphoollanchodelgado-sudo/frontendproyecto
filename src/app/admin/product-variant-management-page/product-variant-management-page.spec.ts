import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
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

describe('ProductVariantManagementPageComponent', () => {
  let fixture: ComponentFixture<ProductVariantManagementPageComponent>;
  let acceptConfirmation: (() => void) | undefined;
  let activateVariant: ReturnType<typeof vi.fn>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    acceptConfirmation = undefined;
    activateVariant = vi.fn().mockResolvedValue(activeVariant);
    addMessage = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProductVariantManagementPageComponent],
      providers: [
        {
          provide: ProductVariantApiService,
          useValue: {
            getVariants: vi.fn().mockResolvedValue([inactiveVariant]),
            getVariantById: vi.fn(),
            createVariant: vi.fn(),
            updateVariant: vi.fn(),
            deactivateVariant: vi.fn(),
            activateVariant
          }
        },
        { provide: ProductApiService, useValue: { getProducts: vi.fn().mockResolvedValue([]) } },
        {
          provide: ConfirmationService,
          useValue: {
            confirm: (options: { accept?: () => void }) => {
              acceptConfirmation = options.accept;
            }
          }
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
    const button: HTMLButtonElement | null =
      fixture.nativeElement.querySelector('button[title="Reactivar"]');

    expect(button).not.toBeNull();
    button?.click();
    expect(acceptConfirmation).toBeDefined();

    acceptConfirmation?.();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(activateVariant).toHaveBeenCalledWith(inactiveVariant.idProductVariant);
    expect(fixture.componentInstance.variants()).toEqual([activeVariant]);
    expect(fixture.nativeElement.querySelector('button[title="Reactivar"]')).toBeNull();
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({
      severity: 'success',
      summary: 'Variante reactivada'
    }));
  });
});
