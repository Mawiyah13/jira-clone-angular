import { InjectionToken } from '@angular/core';
import { OverlayRef } from '@angular/cdk/overlay';
import type { BottomSheetData } from './bottom-sheet.component';

export const BOTTOM_SHEET_DATA = new InjectionToken<BottomSheetData>('BOTTOM_SHEET_DATA');
export const BOTTOM_SHEET_OVERLAY_REF = new InjectionToken<OverlayRef>('BOTTOM_SHEET_OVERLAY_REF');
