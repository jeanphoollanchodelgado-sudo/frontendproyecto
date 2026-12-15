import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { StockMovement } from '../../core/models/stock-movement.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { StockMovementApiService } from '../../core/services/stock-movement-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';

@Component({
  selector: 'app-stock-movement-history-page',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    TagModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './stock-movement-history-page.html',
  styleUrl: './stock-movement-history-page.css'
})
export class StockMovementHistoryPageComponent implements OnInit {
  private readonly movementApi = inject(StockMovementApiService);

  readonly movements = signal<StockMovement[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsMovement = signal<StockMovement | null>(null);
  readonly filteredMovements = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.movements();
    }

    return this.movements().filter((movement) =>
      [
        movement.idStockMovement,
        movement.idProductVariant,
        movement.productName,
        movement.size?.toString() ?? '',
        movement.color ?? '',
        movement.idUser ?? '',
        movement.idOrder ?? '',
        movement.movementType,
        movement.quantity?.toString() ?? '',
        movement.description ?? ''
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });

  ngOnInit(): void {
    void this.loadMovements();
  }

  async loadMovements(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.movements.set(await this.movementApi.getMovements());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo cargar el historial de movimientos.'));
    } finally {
      this.loading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  async showDetails(movement: StockMovement): Promise<void> {
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    this.detailsError.set(null);
    this.detailsMovement.set(null);
    try {
      this.detailsMovement.set(await this.movementApi.getMovementById(movement.idStockMovement));
    } catch (error: unknown) {
      this.detailsError.set(getApiErrorMessage(error, 'No se pudo consultar el movimiento.'));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  movementTypeLabel(type: string): string {
    switch (type.toUpperCase()) {
      case 'ENTRY':
        return 'Entrada';
      case 'EXIT':
        return 'Salida';
      case 'ADJUSTMENT':
        return 'Ajuste';
      case 'SALE':
        return 'Venta';
      default:
        return type;
    }
  }

  movementSeverity(type: string): 'success' | 'danger' | 'info' | 'secondary' {
    switch (type.toUpperCase()) {
      case 'ENTRY':
        return 'success';
      case 'EXIT':
        return 'danger';
      case 'ADJUSTMENT':
        return 'info';
      default:
        return 'secondary';
    }
  }
}
