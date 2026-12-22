export type OrderStatusSeverity = 'success' | 'warn' | 'danger' | 'secondary';

export function orderStatusLabel(status: string | null): string {
  switch (normalizeOrderStatus(status)) {
    case 'PENDIENTE':
    case 'PENDIENTE_PAGO':
    case 'PENDING':
    case 'PENDING_PAYMENT':
      return 'Pendiente de pago';
    case 'PAGADO':
    case 'PAID':
      return 'Pagado';
    case 'EN_PREPARACION':
      return 'En preparación';
    case 'ENVIADO':
    case 'SHIPPED':
      return 'Enviado';
    case 'ENTREGADO':
    case 'DELIVERED':
      return 'Entregado';
    case 'CANCELADO':
    case 'CANCELED':
    case 'CANCELLED':
      return 'Cancelado';
    default:
      return status?.trim() || 'No informado';
  }
}

export function orderStatusSeverity(status: string | null): OrderStatusSeverity {
  switch (normalizeOrderStatus(status)) {
    case 'PENDIENTE':
    case 'PENDIENTE_PAGO':
    case 'PENDING':
    case 'PENDING_PAYMENT':
      return 'warn';
    case 'PAGADO':
    case 'PAID':
    case 'EN_PREPARACION':
    case 'ENVIADO':
    case 'SHIPPED':
    case 'ENTREGADO':
    case 'DELIVERED':
      return 'success';
    case 'CANCELADO':
    case 'CANCELED':
    case 'CANCELLED':
      return 'danger';
    default:
      return 'secondary';
  }
}

function normalizeOrderStatus(status: string | null): string {
  return status?.trim().toLocaleUpperCase().replace(/[\s-]+/g, '_') ?? '';
}
