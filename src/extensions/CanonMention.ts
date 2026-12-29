import { Mark, mergeAttributes } from '@tiptap/core'
import type { EntityType } from '../types/studio'

export interface CanonMentionOptions {
  HTMLAttributes: Record<string, string>
}

export const CanonMention = Mark.create<CanonMentionOptions>({
  name: 'canonMention',

  inclusive: false,

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      entityId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-entity-id'),
        renderHTML: (attributes) => {
          if (!attributes.entityId) return {}
          return { 'data-entity-id': attributes.entityId as string }
        },
      },
      entityType: {
        default: 'character' as EntityType,
        parseHTML: (element) =>
          (element.getAttribute('data-entity-type') as EntityType | null) ?? 'character',
        renderHTML: (attributes) => {
          if (!attributes.entityType) return {}
          return { 'data-entity-type': attributes.entityType as string }
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-canon-mention="true"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const entityType = (HTMLAttributes['data-entity-type'] as string | undefined) ?? 'character'
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-canon-mention': 'true',
        class: `canon-mention canon-mention--${entityType}`,
      }),
      0,
    ]
  },
})
