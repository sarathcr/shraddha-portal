import type { Meta, StoryObj } from '@storybook/vue3'
import { RichTextContent } from '@/shared/components'

// A small embedded PNG, as the New Request editor saves it
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAoCAIAAAAt2Q6oAAAAOUlEQVR42u3OMQ0AAAgDsM2/aDDBQUgV1J0kOdgFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQXFBQdbGgEHs6xsVwAAAABJRU5ErkJggg=='

const meta: Meta<typeof RichTextContent> = {
  title: 'Shared/RichTextContent',
  component: RichTextContent,
  tags: ['autodocs'],
  argTypes: { content: { control: 'text' } },
}

export default meta
type Story = StoryObj<typeof RichTextContent>

export const Formatting: Story = {
  args: {
    content:
      '<h2>Plan</h2><p><strong>Bold</strong>, <em>italic</em>, <u>underline</u>, <s>strike</s>, H<sub>2</sub>O, x<sup>2</sup>.</p><ol><li>First</li><li>Second</li></ol><ul><li>Bullet</li></ul><p class="ql-align-center">Centred</p><p class="ql-indent-1">Indented</p><p><a href="https://example.org" target="_blank" rel="noopener">A link</a></p>',
  },
}

export const WithImage: Story = {
  args: {
    content: `<p>Floor plan below, scaled to fit:</p><p><img src="${PNG}" alt="Floor plan"></p>`,
  },
}

export const UnsafeMarkupRemoved: Story = {
  args: {
    content:
      '<p>Safe text</p><img src="javascript:alert(1)"><img src=x onerror="alert(1)"><a href="javascript:alert(1)">bad link</a><script>alert(1)<\/script>',
  },
}
