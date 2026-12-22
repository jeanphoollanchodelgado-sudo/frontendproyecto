export type PaymentStatusSeverity = 'success' | 'warn' | 'danger' | 'secondary';

export function paymentStatusLabel(status: string | null): string {
  const normalized = normalizePaymentStatus(status);
  switch (normalized) {
    case 'APPROVED':
    case 'APROBADO':
    case 'PAID':
    case 'PAGADO':
      return 'Pagado';
    case 'PENDING':
    case 'PENDIENTE':
    case 'PENDING_PAYMENT':
    case 'PENDIENTE_PAGO':
      return 'Pendiente';
    case 'REJECTED':
    case 'RECHAZADO':
      return 'Rechazado';
    case 'FAILED':
    case 'FALLIDO':
      return 'Fallido';
    case 'CANCELED':
    case 'CANCELLED':
    case 'CANCELADO':
      return 'Cancelado';
    case 'SIMULATED':
    case 'SIMULADO':
      return 'Simulado';
    default:
      return status?.trim() || 'Pendiente';
  }
}

export function paymentStatusSeverity(status: string | null): PaymentStatusSeverity {
  switch (normalizePaymentStatus(status)) {
    case 'APPROVED':
    case 'APROBADO':
    case 'PAID':
    case 'PAGADO':
      return 'success';
    case 'PENDING':
    case 'PENDIENTE':
    case 'PENDING_PAYMENT':
    case 'PENDIENTE_PAGO':
      return 'warn';
    case 'REJECTED':
    case 'RECHAZADO':
    case 'FAILED':
    case 'FALLIDO':
      return 'danger';
    case 'CANCELED':
    case 'CANCELLED':
    case 'CANCELADO':
      return 'secondary';
    default:
      return 'secondary';
  }
}

function normalizePaymentStatus(status: string | null): string {
  return status?.trim().toLocaleUpperCase().replace(/[\s-]+/g, '_') ?? '';
}
