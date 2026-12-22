import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StockMovement } from '../../core/models/stock-movement.models';
import { StockMovementApiService } from '../../core/services/stock-movement-api.service';
import { StockMovementHistoryPageComponent } from './stock-movement-history-page';
import { vi } from 'vitest';

const movement: StockMovement = {
  idStockMovement: 'movement-1',
  idProductVariant: 'variant-1',
  productName: 'Runner',
  size: 38,
  color: 'Black',
  idUser: 'user-1',
  idOrder: 'order-1',
  movementType: 'ENTRY',
  quantity: 4,
  description: 'Restock',
  movementDate: '2026-01-01T10:00:00Z',
  createdAt: null,
  updatedAt: null
};

describe('StockMovementHistoryPageComponent', () => {
  let fixture: ComponentFixture<StockMovementHistoryPageComponent>;
  let component: StockMovementHistoryPageComponent;
  let getMovements: ReturnType<typeof vi.fn>;
  let getMovementById: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getMovements = vi.fn().mockResolvedValue([movement]);
    getMovementById = vi.fn().mockResolvedValue(movement);
    await TestBed.configureTestingModule({
      imports: [StockMovementHistoryPageComponent],
      providers: [
        provideRouter([]),
        { provide: StockMovementApiService, useValue: { getMovements, getMovementById } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(StockMovementHistoryPageComponent);
    component = fixture.componentInstance;
  });

  it('loads movements and filters across movement fields', async () => {
    await component.loadMovements();
    expect(component.movements()).toEqual([movement]);
    expect(component.loading()).toBe(false);
    expect(component.filteredMovements()).toHaveLength(1);

    component.updateSearch({ target: { value: 'ORDER-1' } } as unknown as Event);
    expect(component.filteredMovements()).toEqual([movement]);
    component.updateSearch({ target: { value: 'missing' } } as unknown as Event);
    expect(component.filteredMovements()).toEqual([]);
    component.updateSearch({ target: { value: '  ' } } as unknown as Event);
    expect(component.filteredMovements()).toEqual([movement]);
  });

  it('shows movement details and reports failures', async () => {
    await component.showDetails(movement);
    expect(getMovementById).toHaveBeenCalledWith('movement-1');
    expect(component.detailsMovement()).toEqual(movement);
    expect(component.detailsVisible()).toBe(true);
    expect(component.detailsLoading()).toBe(false);

    getMovementById.mockRejectedValueOnce(new Error('movement unavailable'));
    await component.showDetails(movement);
    expect(component.detailsError()).toContain('movement unavailable');
    expect(component.detailsLoading()).toBe(false);
  });

  it('maps each movement type to its label and severity', async () => {
    getMovements.mockRejectedValueOnce(new Error('offline'));
    await component.loadMovements();
    expect(component.errorMessage()).toContain('offline');

    expect(component.movementTypeLabel('ENTRY')).toBe('Entrada');
    expect(component.movementTypeLabel('EXIT')).toBe('Salida');
    expect(component.movementTypeLabel('ADJUSTMENT')).toBe('Ajuste');
    expect(component.movementTypeLabel('SALE')).toBe('Venta');
    expect(component.movementTypeLabel('OTHER')).toBe('OTHER');
    expect(component.movementSeverity('ENTRY')).toBe('success');
    expect(component.movementSeverity('EXIT')).toBe('danger');
    expect(component.movementSeverity('ADJUSTMENT')).toBe('info');
    expect(component.movementSeverity('SALE')).toBe('secondary');
  });
});
