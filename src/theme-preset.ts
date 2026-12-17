import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'
import AuraFloatLabel from '@primeuix/themes/aura/floatlabel'

export const myPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f0f3ff',
      100: '#e0e7ff',
      200: '#c7d2fe',
      300: '#a5b4fc',
      400: '#818cf8',
      500: '#6366f1',
      600: '#4f46e5',
      700: '#4338ca',
      800: '#3730a3',
      900: '#312e81',
      950: '#1e1b4b',
    },
    secondary: {
      50: '#ecfdf5',
      100: '#d1fae5',
      200: '#a7f3d0',
      300: '#6ee7b7',
      400: '#34d399',
      500: '#10b981',
      600: '#059669',
      700: '#047857',
      800: '#065f46',
      900: '#064e3b',
      950: '#022c22',
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
      },
    },
  },
  components: {
    button: {
      root: {
        borderRadius: '0.75rem',
      },
    },
    select: {
      root: {
        borderRadius: '{border.radius.md}',
      },
    },
    multiselect: {
      root: {
        borderRadius: '{border.radius.md}',
      },
    },
    toggleswitch: {
      colorScheme: {
        light: {
          root: {
            disabledBackground: '#8793c3',
          },
          handle: {
            disabledBackground: '#ffffff',
          },
        },
      },
    },
    inputtext: {
      root: {
        borderRadius: '{border.radius.md}',
        focusBorderColor: 'var(--color-brand-primary)',
        focusRing: {
          color: 'color-mix(in srgb, var(--color-brand-primary) 20%, transparent)',
        },
      },
    },
    textarea: {
      root: {
        focusBorderColor: 'var(--color-brand-primary)',
        focusRing: {
          color: 'color-mix(in srgb, var(--color-brand-primary) 20%, transparent)',
        },
      },
    },
    floatlabel: {
      ...AuraFloatLabel,
      root: {
        ...AuraFloatLabel.root,
        focusColor: 'var(--color-brand-primary)',
      },
    },
    accordion: {
      panel: {
        borderWidth: '0',
      },
      header: {
        background: '{surface.100}',
        hoverBackground: '{surface.0}',
        activeBackground: '{surface.100}',
        activeHoverBackground: '{surface.0}',
        borderWidth: '0',
        borderRadius: '{border.radius.md}',
      },
      content: {
        background: '{surface.0}',
        borderWidth: '1px',
        borderColor: '{content.border.color}',
      },
    },
    tabs: {
      navButton: {
        shadow: 'none',
      },
      // Grey baseline and active underline share one thickness; tabs and the bar overlap the baseline
      tablist: {
        borderWidth: '0 0 2px 0',
      },
      tab: {
        borderWidth: '0 0 2px 0',
        margin: '0 0 -2px 0',
      },
      activeBar: {
        height: '2px',
        bottom: '-2px',
      },
    },
  },
})
