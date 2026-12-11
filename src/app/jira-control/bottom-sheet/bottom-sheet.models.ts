import { TemplateRef } from '@angular/core';

export interface BottomSheetOption<T = unknown> {
  value: T;
  label: string;
  subtitle?: string;
  icon?: string;
  iconColor?: string;
  avatarUrl?: string;
  selected?: boolean;
  disabled?: boolean;
}

export interface BottomSheetSelectConfig<T = unknown> {
  title: string;
  options: BottomSheetOption<T>[];
  multiple?: boolean;
  onSelect?: (value: T) => void;
  onMultiChange?: (values: T[]) => void;
}

export interface BottomSheetTemplateConfig {
  title: string;
  template: TemplateRef<unknown>;
  context?: Record<string, unknown>;
}
