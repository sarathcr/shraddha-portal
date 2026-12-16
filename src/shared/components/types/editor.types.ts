/**
 * TypeScript interfaces and types for RichTextEditor component
 */

export type EditorToolbarPreset = 'minimal' | 'standard' | 'full'

export type EditorToolbarOption =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'link'
  | 'image'
  | 'clean'
  | 'blockquote'
  | 'code-block'
  | { header: 1 | 2 | 3 | 4 | 5 | 6 | false }
  | { header: Array<1 | 2 | 3 | 4 | 5 | 6 | false> }
  | { list: 'ordered' | 'bullet' }
  | { script: 'sub' | 'super' }
  | { indent: '-1' | '+1' }
  | { direction: 'rtl' }
  | { size: Array<'small' | false | 'large' | 'huge'> }
  | { color: string[] }
  | { background: string[] }
  | { font: string[] }
  | { align: Array<'' | 'center' | 'right' | 'justify'> }
  | string
  | Record<string, unknown>

export type CustomToolbarConfig = Array<EditorToolbarOption | EditorToolbarOption[]>

export interface RichTextEditorProps {
  /**
   * HTML or text content bound via v-model
   */
  modelValue?: string
  /**
   * Placeholder text displayed when editor content is empty
   */
  placeholder?: string
  /**
   * Read-only mode prohibiting edits while retaining normal appearance
   * @default false
   */
  readonly?: boolean
  /**
   * Disabled state applying dimmed opacity and prohibiting interaction
   * @default false
   */
  disabled?: boolean
  /**
   * Shows skeleton loading state instead of editor
   * @default false
   */
  loading?: boolean
  /**
   * Height of the editor content area (e.g. '240px', '320px')
   * @default '240px'
   */
  height?: string
  /**
   * Minimum height of the editor content area
   * @default '180px'
   */
  minHeight?: string
  /**
   * Toolbar preset ('minimal' | 'standard' | 'full') or custom Quill toolbar configuration array
   * @default 'standard'
   */
  toolbar?: EditorToolbarPreset | CustomToolbarConfig
  /**
   * Indicates validation error state
   * @default false
   */
  invalid?: boolean
  /**
   * Validation error message displayed below editor
   */
  errorMessage?: string
  /**
   * Appends required indicator asterisk (*) to label
   * @default false
   */
  required?: boolean
  /**
   * Optional field label displayed above editor
   */
  label?: string
  /**
   * Adds Insert Image, embedding PNG, JPEG, GIF, or WebP files up to 1 MB as data URLs.
   * Leave off for comment editors.
   * @default false
   */
  image?: boolean
}

export interface RichTextEditorEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'text-change', event: unknown): void
  (e: 'selection-change', event: unknown): void
  (e: 'blur', event: FocusEvent): void
  (e: 'focus', event: FocusEvent): void
}

/** Backwards-compatibility aliases */
export type CommonEditorProps = RichTextEditorProps
export type CommonEditorEmits = RichTextEditorEmits
