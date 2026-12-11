export interface StoryMeta<TComponent = unknown> {
  title: string;
  component?: TComponent;
  tags?: string[];
  parameters?: {
    a11y?: {
      config?: {
        rules?: Array<{ id: string; enabled: boolean }>;
      };
    };
    docs?: {
      description?: {
        component?: string;
      };
    };
  };
  argTypes?: Record<string, unknown>;
}

export interface StoryObj<TArgs = Record<string, unknown>> {
  args?: TArgs;
  render?: (args: TArgs) => { template: string; props?: Record<string, unknown> };
  parameters?: Record<string, unknown>;
}
