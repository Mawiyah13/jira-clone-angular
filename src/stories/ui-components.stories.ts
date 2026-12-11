import { AvatarComponent } from '@trungk18/jira-control/avatar/avatar.component';
import { BottomSheetComponent } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.component';
import { ButtonComponent } from '@trungk18/jira-control/button/button.component';
import { UndoToastComponent } from '@trungk18/jira-control/undo-toast/undo-toast.component';
import { CommandPaletteComponent } from '@trungk18/project/components/command-palette/command-palette.component';
import { ShortcutsModalComponent } from '@trungk18/project/components/shortcuts-modal/shortcuts-modal.component';
import { StoryMeta, StoryObj } from './story-types';

const defaultA11yParams = {
  a11y: {
    config: {
      rules: [
        { id: 'color-contrast', enabled: true },
        { id: 'button-name', enabled: true }
      ]
    }
  }
};

export const ButtonMeta: StoryMeta<typeof ButtonComponent> = {
  title: 'Design System/Button',
  component: ButtonComponent,
  tags: ['autodocs'],
  parameters: defaultA11yParams
};

export const PrimaryButton: StoryObj = {
  args: { className: 'btn-primary', isWorking: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<j-button [className]="className" [isWorking]="isWorking" [disabled]="disabled">Save changes</j-button>`
  })
};

export const AvatarMeta: StoryMeta<typeof AvatarComponent> = {
  title: 'Design System/Avatar',
  component: AvatarComponent,
  tags: ['autodocs'],
  parameters: defaultA11yParams
};

export const DefaultAvatar: StoryObj = {
  args: {
    avatarUrl: 'https://res.cloudinary.com/dvujyxh7e/image/upload/c_scale,w_48/v1592405732/ironman_c3jrbc.jpg',
    name: 'Tony Stark',
    size: 32,
    rounded: true
  }
};

export const BadgeStory: StoryObj = {
  render: () => ({
    template: `<span class="count-badge">4 / 3 WIP</span>`
  }),
  parameters: defaultA11yParams
};

export const ChipStory: StoryObj = {
  render: () => ({
    template: `<button type="button" class="filter-chip"><span>Urgent</span></button>`
  }),
  parameters: defaultA11yParams
};

export const ToastMeta: StoryMeta<typeof UndoToastComponent> = {
  title: 'Design System/Toast',
  component: UndoToastComponent,
  tags: ['autodocs'],
  parameters: defaultA11yParams
};

export const BottomSheetMeta: StoryMeta<typeof BottomSheetComponent> = {
  title: 'Design System/BottomSheet',
  component: BottomSheetComponent,
  tags: ['autodocs'],
  parameters: defaultA11yParams
};

export const CommandPaletteMeta: StoryMeta<typeof CommandPaletteComponent> = {
  title: 'Design System/CommandPalette',
  component: CommandPaletteComponent,
  tags: ['autodocs'],
  parameters: defaultA11yParams
};

export const DialogMeta: StoryMeta<typeof ShortcutsModalComponent> = {
  title: 'Design System/Dialog',
  component: ShortcutsModalComponent,
  tags: ['autodocs'],
  parameters: defaultA11yParams
};
