const md3ButtonVariants = [
  {
    color: 'primary',
    variant: 'solid',
    class: [
      'rounded-full text-center justify-center text-sm font-semibold normal-case tracking-normal text-white',
      'bg-[linear-gradient(to_top_right,var(--color-primary-600)_0%,var(--color-primary-500)_55%,color-mix(in_srgb,white_28%,var(--color-primary-400))_100%)]',
      'shadow-[0_2px_8px_rgba(0,0,0,0.1)]',
      'hover:bg-[linear-gradient(to_top_right,var(--color-primary-500)_0%,var(--color-primary-400)_55%,color-mix(in_srgb,white_34%,var(--color-primary-300))_100%)]',
      'active:bg-[linear-gradient(to_top_right,var(--color-primary-600)_0%,var(--color-primary-500)_55%,color-mix(in_srgb,white_18%,var(--color-primary-400))_100%)]',
      'disabled:bg-primary-700 disabled:text-white/60 disabled:shadow-none',
      'aria-disabled:bg-primary-700 aria-disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-primary-700/40'
    ].join(' ')
  },
  {
    color: 'primary',
    variant: 'solid',
    size: 'md',
    class: 'h-8'
  },
  {
    color: 'primary',
    variant: 'soft',
    class: [
      'bg-primary-100 text-primary-900',
      'hover:bg-primary-200',
      'active:bg-primary-200',
      'disabled:bg-primary-100 disabled:text-primary-900/40',
      'aria-disabled:bg-primary-100 aria-disabled:text-primary-900/40',
      'focus-visible:outline-3 focus-visible:outline-primary-700/40'
    ].join(' ')
  },
  {
    color: 'primary',
    variant: 'subtle',
    class: [
      'bg-primary-100 text-primary-800',
      'ring ring-inset ring-primary-700/20',
      'hover:bg-primary-200',
      'active:bg-primary-200',
      'disabled:bg-primary-100 disabled:text-primary-800/40',
      'focus-visible:outline-3 focus-visible:outline-primary-700/40'
    ].join(' ')
  },
  {
    color: 'primary',
    variant: 'outline',
    class: [
      'bg-transparent text-primary-700',
      'ring ring-inset ring-primary-700/40',
      'hover:bg-primary-700/10',
      'active:bg-primary-700/15',
      'disabled:text-primary-700/40 disabled:ring-primary-700/20',
      'focus-visible:outline-3 focus-visible:outline-primary-700/40'
    ].join(' ')
  },
  {
    color: 'primary',
    variant: 'ghost',
    class: [
      'text-primary-700',
      'hover:bg-primary-700/10',
      'active:bg-primary-700/15',
      'disabled:text-primary-700/40',
      'focus-visible:outline-3 focus-visible:outline-primary-700/40'
    ].join(' ')
  },
  {
    color: 'primary',
    variant: 'link',
    class: [
      'text-primary-700',
      'hover:text-primary-800',
      'active:text-primary-900',
      'disabled:text-primary-700/40',
      'focus-visible:outline-3 focus-visible:outline-primary-700/40'
    ].join(' ')
  },

  {
    color: 'secondary',
    variant: 'solid',
    class: [
      'bg-secondary-800 text-white',
      'hover:bg-secondary-700',
      'active:bg-secondary-900',
      'disabled:bg-secondary-800 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-secondary-800/40'
    ].join(' ')
  },
  {
    color: 'secondary',
    variant: 'soft',
    class: [
      'bg-secondary-100 text-secondary-900',
      'hover:bg-secondary-200',
      'active:bg-secondary-200',
      'disabled:bg-secondary-100 disabled:text-secondary-900/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-800/40'
    ].join(' ')
  },
  {
    color: 'secondary',
    variant: 'outline',
    class: [
      'bg-transparent text-secondary-800',
      'ring ring-inset ring-secondary-400',
      'hover:bg-secondary-900/10',
      'active:bg-secondary-900/15',
      'disabled:text-secondary-800/40 disabled:ring-secondary-400/20',
      'focus-visible:outline-3 focus-visible:outline-secondary-800/40'
    ].join(' ')
  },
  {
    color: 'secondary',
    variant: 'ghost',
    class: [
      'text-secondary-800',
      'hover:bg-secondary-900/10',
      'active:bg-secondary-900/15',
      'disabled:text-secondary-800/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-800/40'
    ].join(' ')
  },
  {
    color: 'secondary',
    variant: 'link',
    class: [
      'text-secondary-700',
      'hover:text-secondary-900',
      'active:text-secondary-950',
      'disabled:text-secondary-700/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-800/40'
    ].join(' ')
  },

  {
    color: 'tertiary',
    variant: 'solid',
    class: [
      'bg-tertiary-700 text-white',
      'hover:bg-tertiary-600',
      'active:bg-tertiary-800',
      'disabled:bg-tertiary-700 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-tertiary-700/40'
    ].join(' ')
  },
  {
    color: 'tertiary',
    variant: 'soft',
    class: [
      'bg-tertiary-100 text-tertiary-900',
      'hover:bg-tertiary-200',
      'active:bg-tertiary-200',
      'disabled:bg-tertiary-100 disabled:text-tertiary-900/40',
      'focus-visible:outline-3 focus-visible:outline-tertiary-700/40'
    ].join(' ')
  },
  {
    color: 'tertiary',
    variant: 'outline',
    class: [
      'bg-transparent text-tertiary-700',
      'ring ring-inset ring-tertiary-700/40',
      'hover:bg-tertiary-700/10',
      'active:bg-tertiary-700/15',
      'disabled:text-tertiary-700/40 disabled:ring-tertiary-700/20',
      'focus-visible:outline-3 focus-visible:outline-tertiary-700/40'
    ].join(' ')
  },
  {
    color: 'tertiary',
    variant: 'ghost',
    class: [
      'text-tertiary-700',
      'hover:bg-tertiary-700/10',
      'active:bg-tertiary-700/15',
      'disabled:text-tertiary-700/40',
      'focus-visible:outline-3 focus-visible:outline-tertiary-700/40'
    ].join(' ')
  },
  {
    color: 'tertiary',
    variant: 'link',
    class: [
      'text-tertiary-700',
      'hover:text-tertiary-800',
      'active:text-tertiary-900',
      'disabled:text-tertiary-700/40',
      'focus-visible:outline-3 focus-visible:outline-tertiary-700/40'
    ].join(' ')
  },

  {
    color: 'error',
    variant: 'solid',
    class: [
      'bg-error-700 text-white',
      'hover:bg-error-600',
      'active:bg-error-800',
      'disabled:bg-error-700 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-error-700/40'
    ].join(' ')
  },
  {
    color: 'error',
    variant: 'soft',
    class: [
      'bg-error-100 text-error-900',
      'hover:bg-error-200',
      'active:bg-error-200',
      'disabled:bg-error-100 disabled:text-error-900/40',
      'focus-visible:outline-3 focus-visible:outline-error-700/40'
    ].join(' ')
  },
  {
    color: 'error',
    variant: 'outline',
    class: [
      'bg-transparent text-error-700',
      'ring ring-inset ring-error-700/40',
      'hover:bg-error-700/10',
      'active:bg-error-700/15',
      'disabled:text-error-700/40 disabled:ring-error-700/20',
      'focus-visible:outline-3 focus-visible:outline-error-700/40'
    ].join(' ')
  },
  {
    color: 'error',
    variant: 'ghost',
    class: [
      'text-error-700',
      'hover:bg-error-700/10',
      'active:bg-error-700/15',
      'disabled:text-error-700/40',
      'focus-visible:outline-3 focus-visible:outline-error-700/40'
    ].join(' ')
  },
  {
    color: 'error',
    variant: 'link',
    class: [
      'text-error-700',
      'hover:text-error-800',
      'active:text-error-900',
      'disabled:text-error-700/40',
      'focus-visible:outline-3 focus-visible:outline-error-700/40'
    ].join(' ')
  },

  {
    color: 'success',
    variant: 'solid',
    class: [
      'bg-green-700 text-white',
      'hover:bg-green-600',
      'active:bg-green-800',
      'disabled:bg-green-700 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-green-700/40'
    ].join(' ')
  },
  {
    color: 'success',
    variant: 'soft',
    class: [
      'bg-green-100 text-green-900',
      'hover:bg-green-200',
      'active:bg-green-200',
      'disabled:bg-green-100 disabled:text-green-900/40',
      'focus-visible:outline-3 focus-visible:outline-green-700/40'
    ].join(' ')
  },
  {
    color: 'success',
    variant: 'outline',
    class: [
      'bg-transparent text-green-700',
      'ring ring-inset ring-green-700/40',
      'hover:bg-green-700/10',
      'active:bg-green-700/15',
      'disabled:text-green-700/40 disabled:ring-green-700/20',
      'focus-visible:outline-3 focus-visible:outline-green-700/40'
    ].join(' ')
  },
  {
    color: 'success',
    variant: 'ghost',
    class: [
      'text-green-700',
      'hover:bg-green-700/10',
      'active:bg-green-700/15',
      'disabled:text-green-700/40',
      'focus-visible:outline-3 focus-visible:outline-green-700/40'
    ].join(' ')
  },

  {
    color: 'warning',
    variant: 'solid',
    class: [
      'bg-amber-700 text-white',
      'hover:bg-amber-600',
      'active:bg-amber-800',
      'disabled:bg-amber-700 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-amber-700/40'
    ].join(' ')
  },
  {
    color: 'warning',
    variant: 'soft',
    class: [
      'bg-amber-100 text-amber-950',
      'hover:bg-amber-200',
      'active:bg-amber-200',
      'disabled:bg-amber-100 disabled:text-amber-950/40',
      'focus-visible:outline-3 focus-visible:outline-amber-700/40'
    ].join(' ')
  },
  {
    color: 'warning',
    variant: 'outline',
    class: [
      'bg-transparent text-amber-800',
      'ring ring-inset ring-amber-700/40',
      'hover:bg-amber-700/10',
      'active:bg-amber-700/15',
      'disabled:text-amber-800/40 disabled:ring-amber-700/20',
      'focus-visible:outline-3 focus-visible:outline-amber-700/40'
    ].join(' ')
  },
  {
    color: 'warning',
    variant: 'ghost',
    class: [
      'text-amber-800',
      'hover:bg-amber-700/10',
      'active:bg-amber-700/15',
      'disabled:text-amber-800/40',
      'focus-visible:outline-3 focus-visible:outline-amber-700/40'
    ].join(' ')
  },

  {
    color: 'info',
    variant: 'solid',
    class: [
      'bg-sky-700 text-white',
      'hover:bg-sky-600',
      'active:bg-sky-800',
      'disabled:bg-sky-700 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-sky-700/40'
    ].join(' ')
  },
  {
    color: 'info',
    variant: 'soft',
    class: [
      'bg-sky-100 text-sky-950',
      'hover:bg-sky-200',
      'active:bg-sky-200',
      'disabled:bg-sky-100 disabled:text-sky-950/40',
      'focus-visible:outline-3 focus-visible:outline-sky-700/40'
    ].join(' ')
  },
  {
    color: 'info',
    variant: 'outline',
    class: [
      'bg-transparent text-sky-800',
      'ring ring-inset ring-sky-700/40',
      'hover:bg-sky-700/10',
      'active:bg-sky-700/15',
      'disabled:text-sky-800/40 disabled:ring-sky-700/20',
      'focus-visible:outline-3 focus-visible:outline-sky-700/40'
    ].join(' ')
  },
  {
    color: 'info',
    variant: 'ghost',
    class: [
      'text-sky-800',
      'hover:bg-sky-700/10',
      'active:bg-sky-700/15',
      'disabled:text-sky-800/40',
      'focus-visible:outline-3 focus-visible:outline-sky-700/40'
    ].join(' ')
  },

  {
    color: 'neutral',
    variant: 'solid',
    class: [
      'bg-secondary-900 text-white',
      'hover:bg-secondary-800',
      'active:bg-secondary-950',
      'disabled:bg-secondary-900 disabled:text-white/60',
      'focus-visible:outline-3 focus-visible:outline-secondary-900/40'
    ].join(' ')
  },
  {
    color: 'neutral',
    variant: 'soft',
    class: [
      'bg-neutral-100 text-secondary-900',
      'hover:bg-neutral-200',
      'active:bg-neutral-200',
      'disabled:bg-neutral-100 disabled:text-secondary-900/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-900/40'
    ].join(' ')
  },
  {
    color: 'neutral',
    variant: 'subtle',
    class: [
      'bg-neutral-100 text-secondary-900',
      'ring ring-inset ring-neutral-300',
      'hover:bg-neutral-200',
      'active:bg-neutral-200',
      'disabled:bg-neutral-100 disabled:text-secondary-900/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-900/40'
    ].join(' ')
  },
  {
    color: 'neutral',
    variant: 'outline',
    class: [
      'bg-transparent text-secondary-900',
      'ring ring-inset ring-neutral-400',
      'hover:bg-secondary-900/10',
      'active:bg-secondary-900/15',
      'disabled:text-secondary-900/40 disabled:ring-neutral-400/20',
      'focus-visible:outline-3 focus-visible:outline-secondary-900/40'
    ].join(' ')
  },
  {
    color: 'neutral',
    variant: 'ghost',
    class: [
      'text-secondary-900',
      'hover:bg-secondary-900/10',
      'active:bg-secondary-900/15',
      'disabled:text-secondary-900/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-900/40'
    ].join(' ')
  },
  {
    color: 'neutral',
    variant: 'link',
    class: [
      'text-secondary-600',
      'hover:text-secondary-900',
      'active:text-secondary-950',
      'disabled:text-secondary-600/40',
      'focus-visible:outline-3 focus-visible:outline-secondary-900/40'
    ].join(' ')
  }
]

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'primary',
      secondary: 'secondary',
      tertiary: 'tertiary',
      neutral: 'neutral',
      error: 'error',
      success: 'green',
      warning: 'amber',
      info: 'sky'
    },

    breadcrumb: {
      slots: {
        list: 'flex flex-wrap items-center gap-x-1.5 gap-y-1',
        item: 'flex max-w-full',
        linkLabel: 'overflow-visible whitespace-normal break-words'
      }
    },

    button: {
      slots: {
        base: [
          'inline-flex items-center justify-center text-center',
          'font-medium',
          'tracking-wide',
          'rounded-full',
          'transition-all',
          'duration-200',
          'ease-out',
          'active:scale-[0.97]',
          'disabled:cursor-not-allowed',
          'disabled:active:scale-100',
          'focus-visible:outline-3',
          'focus-visible:outline-offset-2'
        ].join(' '),

        label: 'truncate',
        leadingIcon: 'shrink-0',
        trailingIcon: 'shrink-0'
      },

      variants: {
        size: {
          xs: {
            base: 'min-h-8 px-3 text-xs gap-1.5'
          },
          sm: {
            base: 'min-h-9 px-4 text-sm gap-2'
          },
          md: {
            base: 'min-h-10 px-5 text-sm gap-2'
          },
          lg: {
            base: 'min-h-12 px-6 text-base gap-2.5'
          },
          xl: {
            base: 'min-h-14 px-7 text-base gap-3'
          }
        }
      },

      compoundVariants: md3ButtonVariants,

      defaultVariants: {
        color: 'primary',
        variant: 'solid',
        size: 'md'
      }
    },

    formField: {
      slots: {
        root: 'w-full',
        container: 'w-full'
      }
    },

    input: {
      slots: {
        root: 'w-full',
        base: 'w-full'
      },

      variants: {
        size: {
          md: {
            base: 'min-h-10 px-5 text-sm gap-2',
            leading: 'ps-5',
            trailing: 'pe-5',
            leadingIcon: 'size-5',
            trailingIcon: 'size-5'
          }
        }
      },

      compoundVariants: [
        {
          leading: true,
          size: 'md',
          class: 'ps-12'
        },
        {
          trailing: true,
          size: 'md',
          class: 'pe-12'
        }
      ],

      defaultVariants: {
        size: 'md'
      }
    },

    textarea: {
      slots: {
        root: 'w-full',
        base: [
          'w-full',
          'rounded-2xl',
          'transition-colors duration-200',
          'focus-visible:ring-2',
          'focus-visible:ring-primary/30'
        ].join(' ')
      },

      defaultVariants: {
        size: 'lg',
        color: 'primary',
        variant: 'outline'
      }
    },

    select: {
      slots: {
        base: 'min-w-56 shrink-0 rounded-2xl transition-colors duration-200',
        content: 'min-w-56 rounded-2xl shadow-lg',
        item: 'rounded-xl',
        itemLabel: 'whitespace-normal'
      },

      variants: {
        size: {
          xs: {
            base: 'min-h-8 px-3 text-xs gap-1.5',
            leading: 'ps-3',
            trailing: 'pe-3',
            leadingIcon: 'size-4',
            trailingIcon: 'size-4'
          },
          sm: {
            base: 'min-h-9 px-4 text-sm gap-2',
            leading: 'ps-4',
            trailing: 'pe-4',
            leadingIcon: 'size-4',
            trailingIcon: 'size-4'
          },
          md: {
            base: 'min-h-10 px-5 text-sm gap-2',
            leading: 'ps-5',
            trailing: 'pe-5',
            leadingIcon: 'size-5',
            trailingIcon: 'size-5'
          },
          lg: {
            base: 'min-h-12 px-6 text-base gap-2.5',
            leading: 'ps-6',
            trailing: 'pe-6',
            leadingIcon: 'size-5',
            trailingIcon: 'size-5'
          },
          xl: {
            base: 'min-h-14 px-7 text-base gap-3',
            leading: 'ps-7',
            trailing: 'pe-7',
            leadingIcon: 'size-6',
            trailingIcon: 'size-6'
          }
        }
      },

      defaultVariants: {
        size: 'md',
        color: 'primary',
        variant: 'outline'
      }
    },

    card: {
      slots: {
        root: [
          'rounded-3xl',
          'bg-elevated',
          'ring-1 ring-default',
          'shadow-sm'
        ].join(' '),

        header: 'px-6 pt-6 sm:px-7',
        body: 'px-6 py-5 sm:px-7',
        footer: 'px-6 pb-6 sm:px-7'
      }
    },

    modal: {
      slots: {
        content: 'rounded-[2rem] shadow-xl',
        header: 'px-6 pt-6',
        body: 'px-6 py-5',
        footer: 'px-6 pb-6'
      }
    },

    slideover: {
      slots: {
        content: 'rounded-t-[2rem] shadow-xl',
        header: 'px-6 pt-6',
        body: 'px-6 py-5',
        footer: 'px-6 pb-6'
      }
    },

    badge: {
      slots: {
        base: 'rounded-full font-medium tracking-wide'
      },

      defaultVariants: {
        size: 'md'
      }
    },

    dropdownMenu: {
      slots: {
        content: 'rounded-2xl p-2 shadow-lg',
        item: 'rounded-xl min-h-10',
        itemLabel: 'font-medium'
      }
    },

    popover: {
      slots: {
        content: 'rounded-3xl p-4 shadow-xl'
      }

    },

    tooltip: {
      slots: {
        content: 'rounded-xl px-3 py-2 font-medium shadow-md'
      }
    },

    tabs: {
      slots: {
        root: 'w-full',
        list: 'rounded-full bg-elevated p-1',
        trigger: 'rounded-full font-medium transition-all duration-200',
        indicator: 'rounded-full'
      }
    },

    checkbox: {
      slots: {
        base: 'rounded-md transition-all duration-200',
        indicator: 'rounded-sm',
        label: 'font-medium'
      }
    },

    radioGroup: {
      slots: {
        item: 'gap-3',
        base: 'rounded-full transition-all duration-200',
        label: 'font-medium'
      }
    },

    switch: {
      slots: {
        base: 'transition-all duration-200',
        thumb: 'rounded-full',
        label: 'font-medium'
      }
    },

    table: {
      slots: {
        root: 'relative max-w-full overflow-x-auto rounded-2xl',
        base: 'w-max min-w-full',
        thead: 'bg-elevated',
        th: 'font-semibold text-muted',
        tr: 'transition-colors hover:bg-elevated',
        td: 'py-4'
      }
    },

    alert: {
      slots: {
        root: [
          'relative w-full overflow-hidden',
          'rounded-3xl p-4 sm:p-5',
          'flex gap-3',
          'ring-1 ring-inset',
          'transition-all duration-200 ease-out'
        ].join(' '),

        wrapper: 'min-w-0 flex-1 flex flex-col gap-1',

        title: [
          'text-xl font-semibold',
          'tracking-tight',
          'leading-5'
        ].join(' '),

        description: [
          'text-sm leading-relaxed',
          'opacity-90'
        ].join(' '),

        icon: 'size-5 shrink-0 mt-0.5',

        avatar: 'shrink-0',

        avatarSize: '2xl',

        actions: [
          'flex flex-wrap items-center',
          'gap-2',
          'shrink-0'
        ].join(' '),

        close: [
          'rounded-full',
          'size-8',
          'flex items-center justify-center',
          'transition-colors duration-200',
          'hover:bg-black/5',
          'active:scale-95'
        ].join(' ')
      },

      variants: {
        color: {
          primary: {
            root: 'bg-primary-50 text-primary-950 ring-primary-200',
            title: 'text-primary-950',
            description: 'text-primary-900',
            icon: 'text-primary-700'
          },

          secondary: {
            root: 'bg-secondary-50 text-secondary-950 ring-secondary-200',
            title: 'text-secondary-950',
            description: 'text-secondary-900',
            icon: 'text-secondary-700'
          },

          success: {
            root: 'bg-green-50 text-green-950 ring-green-200',
            title: 'text-green-950',
            description: 'text-green-900',
            icon: 'text-green-700'
          },

          info: {
            root: 'bg-primary-800 text-primary-950 ring-primary-200',
            title: 'text-primary-950',
            description: 'text-primary-900',
            icon: 'text-primary-700'
          },

          warning: {
            root: 'bg-amber-50 text-amber-950 ring-amber-200',
            title: 'text-amber-950',
            description: 'text-amber-900',
            icon: 'text-amber-700'
          },

          error: {
            root: 'bg-red-50 text-red-950 ring-red-200',
            title: 'text-red-950',
            description: 'text-red-900',
            icon: 'text-red-700'
          },

          neutral: {
            root: 'bg-neutral-100 text-neutral-950 ring-neutral-200',
            title: 'text-neutral-950',
            description: 'text-neutral-800',
            icon: 'text-neutral-700'
          }
        },

        variant: {
          soft: {
            root: 'shadow-sm'
          },

          outline: {
            root: 'bg-transparent shadow-none'
          },

          subtle: {
            root: 'ring-0 shadow-none'
          },

          solid: {
            root: 'shadow-md',
            title: 'text-inverted',
            description: 'text-inverted',
            icon: 'text-inverted'
          }
        },

        orientation: {
          horizontal: {
            root: 'flex-col items-stretch sm:flex-row sm:items-center',
            actions: 'w-full sm:ml-auto sm:w-auto'
          },

          vertical: {
            root: 'items-start',
            actions: 'mt-3 items-start'
          }
        }
      },

      defaultVariants: {
        color: 'primary',
        variant: 'soft',
        orientation: 'horizontal'
      }
    }

  }
})
