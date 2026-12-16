import type { Meta, StoryObj } from '@storybook/vue3'
import { RichTextEditor } from '@/shared/components'

const meta: Meta<typeof RichTextEditor> = {
  title: 'Shared/RichTextEditor',
  component: RichTextEditor,
  tags: ['autodocs'],
  argTypes: {
    modelValue: { control: 'text' },
    placeholder: { control: 'text' },
    readonly: { control: 'boolean' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    height: { control: 'text' },
    minHeight: { control: 'text' },
    toolbar: {
      control: 'select',
      options: ['minimal', 'standard', 'full'],
    },
    invalid: { control: 'boolean' },
    errorMessage: { control: 'text' },
    required: { control: 'boolean' },
    label: { control: 'text' },
    image: { control: 'boolean' },
  },
}

export default meta
type Story = StoryObj<typeof RichTextEditor>

export const Default: Story = {
  args: {
    label: 'Description',
    placeholder: 'Enter content...',
  },
}

export const WithPlaceholder: Story = {
  args: {
    label: 'Document Content',
    placeholder: 'Type your message or notes here...',
  },
}

export const PreFilledContent: Story = {
  args: {
    label: 'Meeting Agenda',
    modelValue:
      '<h2>Project Kickoff Agenda</h2><p>Welcome everyone to the <strong>Shraddha Portal</strong> initiative.</p><ul><li>Architecture Overview</li><li>Milestones &amp; Deliverables</li><li>Next steps</li></ul>',
  },
}

export const ReadOnly: Story = {
  args: {
    label: 'Published Summary (Read-Only)',
    readonly: true,
    modelValue:
      '<p>This document is in <em>read-only</em> mode. Formatting controls and content editing are disabled.</p>',
  },
}

export const Disabled: Story = {
  args: {
    label: 'Archived Section (Disabled)',
    disabled: true,
    modelValue: '<p>This editor is disabled and cannot be interacted with.</p>',
  },
}

export const ToolbarMinimal: Story = {
  args: {
    label: 'Quick Note (Minimal Toolbar)',
    toolbar: 'minimal',
    placeholder: 'Quick notes with basic formatting...',
  },
}

export const ToolbarStandard: Story = {
  args: {
    label: 'Standard Editor',
    toolbar: 'standard',
    placeholder: 'Standard editor with headings, lists, and formatting...',
  },
}

export const ToolbarFull: Story = {
  args: {
    label: 'Article Editor (Full Toolbar)',
    toolbar: 'full',
    placeholder:
      'Full formatting: headings, scripts, lists, indent, alignment, quotes, and code...',
  },
}

export const VaryingHeights: Story = {
  args: {
    label: 'Expanded Height Editor',
    height: '400px',
    minHeight: '300px',
    placeholder: 'Editor with extended 400px height...',
  },
}

export const ValidationError: Story = {
  args: {
    label: 'Feedback Description',
    required: true,
    invalid: true,
    errorMessage: 'Description is required and cannot be empty.',
    placeholder: 'Enter required feedback...',
  },
}

export const Loading: Story = {
  args: {
    label: 'Meeting Agenda (Loading)',
    loading: true,
  },
}

export const WithImages: Story = {
  args: {
    label: 'Request Description',
    image: true,
    placeholder: 'Insert Image accepts PNG, JPEG, GIF, or WebP up to 1 MB...',
  },
}

export const FullPresetWithImages: Story = {
  args: {
    label: 'Full toolbar with images',
    toolbar: 'full',
    image: true,
    modelValue:
      '<h2>Heading</h2><p class="ql-align-center">Centred text</p><p class="ql-indent-1">Indented, with H<sub>2</sub>O</p>',
  },
}
