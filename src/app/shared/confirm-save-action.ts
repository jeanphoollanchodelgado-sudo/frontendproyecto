import { ConfirmationService } from 'primeng/api';

export function confirmSaveAction(
  confirmationService: ConfirmationService,
  message: string,
  accept: () => void
): void {
  confirmationService.confirm({
    header: 'Confirmación',
    message,
    icon: 'pi pi-info-circle',
    acceptLabel: 'Aceptar',
    rejectLabel: 'Cancelar',
    acceptIcon: 'pi pi-check',
    rejectIcon: 'pi pi-times',
    acceptButtonStyleClass: 'p-button-contrast',
    rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
    defaultFocus: 'reject',
    accept
  });
}
