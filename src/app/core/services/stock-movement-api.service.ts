import { Injectable, inject } from '@angular/core';
import { Api } from '../../api/api';
import { apistockmovementgetall } from '../../api/fn/stock-movement/apistockmovementgetall';
import { apistockmovementgetbyid } from '../../api/fn/stock-movement/apistockmovementgetbyid';
import { apistockmovementinsert } from '../../api/fn/stock-movement/apistockmovementinsert';
import { StockMovement, StockMovementCreateRequest } from '../models/stock-movement.models';

@Injectable({ providedIn: 'root' })
export class StockMovementApiService {
  private readonly api = inject(Api);

  async getMovements(): Promise<StockMovement[]> {
    const movements = await this.api.invoke(apistockmovementgetall);
    if (!Array.isArray(movements) || !movements.every((movement) =>
      movement && typeof movement.idStockMovement === 'string' &&
      typeof movement.idProductVariant === 'string'
    )) {
      throw new Error('El backend no devolvió una lista de movimientos válida.');
    }
    return movements;
  }

  async getMovementById(id: string): Promise<StockMovement> {
    const movement = await this.api.invoke(apistockmovementgetbyid, { id });
    if (!movement || typeof movement.idStockMovement !== 'string') {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el movimiento.');
    }
    return movement;
  }

  async createMovement(request: StockMovementCreateRequest): Promise<StockMovement> {
    const movement = await this.api.invoke(apistockmovementinsert, {
      body: {
        idProductVariant: request.idProductVariant,
        idUser: request.idUser,
        movementType: request.movementType,
        quantity: request.quantity,
        description: request.description ?? undefined
      }
    });
    if (!movement || typeof movement.idStockMovement !== 'string') {
      throw new Error('El backend no devolvió el movimiento registrado.');
    }
    return movement;
  }
}
