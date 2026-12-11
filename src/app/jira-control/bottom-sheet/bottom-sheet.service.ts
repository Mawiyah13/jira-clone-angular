import { Injectable, Injector } from '@angular/core';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { BottomSheetComponent, BottomSheetData } from './bottom-sheet.component';
import { BottomSheetSelectConfig, BottomSheetTemplateConfig } from './bottom-sheet.models';
import { BOTTOM_SHEET_DATA, BOTTOM_SHEET_OVERLAY_REF } from './bottom-sheet.tokens';

@Injectable({
  providedIn: 'root'
})
export class BottomSheetService {
  private _activeOverlayRef: OverlayRef | null = null;

  constructor(private _overlay: Overlay, private _injector: Injector) {}

  openSelect<T>(config: BottomSheetSelectConfig<T>): OverlayRef {
    return this._open({ mode: 'select', config: config as BottomSheetSelectConfig<unknown> });
  }

  openTemplate(config: BottomSheetTemplateConfig): OverlayRef {
    return this._open({ mode: 'template', config });
  }

  close(): void {
    if (this._activeOverlayRef) {
      this._activeOverlayRef.dispose();
      this._activeOverlayRef = null;
    }
  }

  private _open(data: BottomSheetData): OverlayRef {
    this.close();

    const overlayRef = this._overlay.create({
      hasBackdrop: true,
      backdropClass: 'j-bottom-sheet-backdrop',
      panelClass: 'j-bottom-sheet-overlay-panel',
      scrollStrategy: this._overlay.scrollStrategies.block(),
      positionStrategy: this._overlay.position().global().bottom('0').centerHorizontally(),
      width: '100%'
    });

    const injector = Injector.create({
      parent: this._injector,
      providers: [
        { provide: BOTTOM_SHEET_DATA, useValue: data },
        { provide: BOTTOM_SHEET_OVERLAY_REF, useValue: overlayRef }
      ]
    });

    const portal = new ComponentPortal(BottomSheetComponent, null, injector);
    overlayRef.attach(portal);

    overlayRef.backdropClick().subscribe(() => overlayRef.dispose());
    overlayRef.detachments().subscribe(() => {
      if (this._activeOverlayRef === overlayRef) {
        this._activeOverlayRef = null;
      }
    });

    this._activeOverlayRef = overlayRef;
    return overlayRef;
  }
}
