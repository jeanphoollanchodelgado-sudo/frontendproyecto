import { Component } from '@angular/core';
import { ConfirmDialog } from 'primeng/confirmdialog';

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  imports: [ConfirmDialog],
  template: '<p-confirmdialog />'
})
export class ConfirmationDialogComponent {}
