/**
 * Drag API — Shared Tailwind Preset
 * Maps Tailwind utilities to CSS custom properties defined in tokens.css
 */

/** Lets opacity modifiers such as bg-primary/90 work with tokens of any colour format. */
const token = (name) =>
  `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`;

const preset = {
  darkMode: ['selector', ':root:not([data-theme="light"])'],
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      shell: '901px', // Unified shell breakpoint: <=900px is mobile, >=901px is desktop
    },
    extend: {
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        card: {
          DEFAULT: token('card'),
          foreground: token('card-foreground'),
        },
        popover: {
          DEFAULT: token('popover'),
          foreground: token('popover-foreground'),
        },
        primary: {
          DEFAULT: token('primary'),
          foreground: token('primary-foreground'),
          hover: token('color-primary-hover'),
          active: token('color-primary-active'),
          subtle: token('color-primary-subtle'),
          glow: token('color-primary-glow'),
          'glow-subtle': token('color-primary-glow-subtle'),
        },
        secondary: {
          DEFAULT: token('secondary'),
          foreground: token('secondary-foreground'),
        },
        muted: {
          DEFAULT: token('muted'),
          foreground: token('muted-foreground'),
        },
        accent: {
          DEFAULT: token('accent'),
          foreground: token('accent-foreground'),
        },
        destructive: {
          DEFAULT: token('destructive'),
          foreground: token('destructive-foreground'),
        },
        border: token('border'),
        input: token('input'),
        ring: token('ring'),
        link: token('link'),
        sidebar: {
          DEFAULT: token('sidebar'),
          foreground: token('sidebar-foreground'),
          primary: token('sidebar-primary'),
          'primary-foreground': token('sidebar-primary-foreground'),
          accent: token('sidebar-accent'),
          'accent-foreground': token('sidebar-accent-foreground'),
          border: token('sidebar-border'),
          ring: token('sidebar-ring'),
        },
        chart: {
          1: token('chart-1'),
          2: token('chart-2'),
          3: token('chart-3'),
          4: token('chart-4'),
          5: token('chart-5'),
        },
        surface: {
          DEFAULT: token('color-surface'),
          raised: token('color-surface-raised'),
          subtle: token('color-surface-subtle'),
          overlay: token('color-surface-overlay'),
          accent: token('color-surface-accent'),
        },
        line: {
          DEFAULT: token('color-line'),
          strong: token('color-line-strong'),
          focus: token('color-line-focus'),
        },
        text: {
          primary: token('color-text-primary'),
          secondary: token('color-text-secondary'),
          muted: token('color-text-muted'),
          inverse: token('color-text-inverse'),
        },
        semantic: {
          success: token('color-success'),
          warning: token('color-warning'),
          danger: token('color-danger'),
          info: token('color-info'),
        },
        state: {
          queued: {
            bg: token('color-state-queued-bg'),
            fg: token('color-state-queued-fg'),
            border: token('color-state-queued-border'),
          },
          running: {
            bg: token('color-state-running-bg'),
            fg: token('color-state-running-fg'),
            border: token('color-state-running-border'),
          },
          passed: {
            bg: token('color-state-passed-bg'),
            fg: token('color-state-passed-fg'),
            border: token('color-state-passed-border'),
          },
          failed: {
            bg: token('color-state-failed-bg'),
            fg: token('color-state-failed-fg'),
            border: token('color-state-failed-border'),
          },
          error: {
            bg: token('color-state-error-bg'),
            fg: token('color-state-error-fg'),
            border: token('color-state-error-border'),
          },
          retrying: {
            bg: token('color-state-retrying-bg'),
            fg: token('color-state-retrying-fg'),
            border: token('color-state-retrying-border'),
          },
          recovered: {
            bg: token('color-state-recovered-bg'),
            fg: token('color-state-recovered-fg'),
            border: token('color-state-recovered-border'),
          },
          uncertain: {
            bg: token('color-state-uncertain-bg'),
            fg: token('color-state-uncertain-fg'),
            border: token('color-state-uncertain-border'),
          },
        },
        ai: {
          'badge-bg': token('color-ai-badge-bg'),
          'badge-fg': token('color-ai-badge-fg'),
          'badge-border': token('color-ai-badge-border'),
          'card-bg': token('color-ai-card-bg'),
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        control: 'var(--radius-control)',
        card: 'var(--radius-card)',
        panel: 'var(--radius-panel)',
        pill: 'var(--radius-pill)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        heading: ['var(--font-display)'],
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
        arabic: ['var(--font-arabic)'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['var(--text-2xs)', { lineHeight: 'var(--leading-tight)' }],
        xs: ['var(--text-xs)', { lineHeight: '16px' }],
        sm: ['var(--text-sm)', { lineHeight: '20px' }],
        base: ['var(--text-base)', { lineHeight: '24px' }],
        md: ['var(--text-md)', { lineHeight: '20px' }],
        lg: ['var(--text-lg)', { lineHeight: '28px' }],
        xl: ['var(--text-xl)', { lineHeight: '28px' }],
        '2xl': ['var(--text-2xl)', { lineHeight: '32px' }],
        '3xl': ['var(--text-3xl)', { lineHeight: '36px' }],
        '4xl': ['var(--text-4xl)', { lineHeight: '40px' }],
        display: ['var(--text-display)', { lineHeight: '36px' }],
      },
      spacing: {
        control: 'var(--control-height)',
        'control-sm': 'var(--control-height-sm)',
        'control-lg': 'var(--control-height-lg)',
        topbar: 'var(--topbar-height)',
        sidebar: 'var(--sidebar-width)',
        'sidebar-collapsed': 'var(--sidebar-collapsed-width)',
        drawer: 'var(--drawer-width)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        panel: 'var(--shadow-panel)',
        card: 'var(--shadow-card)',
        'scalar-1': 'var(--shadow-scalar-1)',
        'scalar-2': 'var(--shadow-scalar-2)',
        hero: 'var(--shadow-hero)',
        glow: 'var(--shadow-glow)',
        'glow-purple': 'var(--shadow-glow-purple)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        normal: 'var(--duration-normal)',
        slow: 'var(--duration-slow)',
      },
    },
  },
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = preset;
}
