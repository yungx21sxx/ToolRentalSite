export default defineAppConfig({
  ui: {
    colorMode: 'light',
    colors: {
      primary: 'red',
      neutral: 'slate'
    },
    select: {
      slots: {
        base: 'relative group rounded-md inline-flex items-center disabled:cursor-not-allowed disabled:opacity-75 transition-colors min-w-0 max-w-full overflow-hidden',
        value: 'truncate pointer-events-none min-w-0',
        placeholder: 'truncate text-dimmed min-w-0',
        content: 'max-h-[min(15rem,var(--reka-select-content-available-height,15rem))] w-(--reka-select-trigger-width) max-w-[calc(100vw-1.5rem)] bg-default shadow-lg rounded-md ring ring-default overflow-hidden origin-(--reka-select-content-transform-origin) pointer-events-auto data-[state=closed]:pointer-events-none! flex flex-col'
      }
    },
    selectMenu: {
      slots: {
        base: 'relative group rounded-md inline-flex items-center disabled:cursor-not-allowed disabled:opacity-75 transition-colors min-w-0 max-w-full overflow-hidden',
        value: 'truncate pointer-events-none min-w-0',
        placeholder: 'truncate text-dimmed min-w-0',
        content: 'max-h-[min(15rem,var(--reka-select-content-available-height,15rem))] w-(--reka-select-trigger-width) max-w-[calc(100vw-1.5rem)] bg-default shadow-lg rounded-md ring ring-default overflow-hidden origin-(--reka-select-content-transform-origin) pointer-events-auto data-[state=closed]:pointer-events-none! flex flex-col max-h-[min(15rem,var(--reka-combobox-content-available-height,15rem))] origin-(--reka-combobox-content-transform-origin) w-(--reka-combobox-trigger-width)'
      }
    },
    button: {
      variants: {
        size: {
          md: {
            base: 'h-10 rounded-xl px-3 text-sm font-medium gap-1.5 transition-all duration-200 active:scale-[0.99]',
            leadingIcon: 'size-5',
            leadingAvatarSize: '2xs',
            trailingIcon: 'size-5'
          }
        }
      }
    },
    breadcrumb: {
      slots: {
        root: 'relative min-w-0 w-full',
        list: 'flex flex-wrap items-center gap-x-1.5 gap-y-2',
        item: 'flex min-w-0 max-w-full',
        link: 'group relative flex max-w-full items-center gap-1.5 text-sm min-w-0 rounded-md',
        linkLabel: 'max-w-full break-words whitespace-normal sm:truncate'
      }
    },
    toaster: {
      slots: {
        viewport: 'fixed flex flex-col w-[calc(100%-2rem)] sm:w-96 z-[100] data-[expanded=true]:h-(--height) focus:outline-none',
        base: 'pointer-events-auto absolute inset-x-0 z-(--index) transform-(--transform) data-[expanded=false]:data-[front=false]:h-(--front-height) data-[expanded=false]:data-[front=false]:*:opacity-0 data-[front=false]:*:transition-opacity data-[front=false]:*:duration-100 data-[state=closed]:animate-[toast-closed_200ms_ease-in-out] data-[state=closed]:data-[expanded=false]:data-[front=false]:animate-[toast-collapsed-closed_200ms_ease-in-out] data-[state=open]:data-[pulsing=odd]:animate-[toast-pulse-a_300ms_ease-out] data-[state=open]:data-[pulsing=even]:animate-[toast-pulse-b_300ms_ease-out] data-[swipe=move]:transition-none transition-[transform,translate,height] duration-200 ease-out'
      },
      variants: {
        position: {
          'top-left': {
            viewport: 'left-4'
          },
          'top-center': {
            viewport: 'left-1/2 transform -translate-x-1/2'
          },
          'top-right': {
            viewport: 'right-4'
          },
          'bottom-left': {
            viewport: 'left-4'
          },
          'bottom-center': {
            viewport: 'left-1/2 transform -translate-x-1/2'
          },
          'bottom-right': {
            viewport: 'right-4'
          }
        },
        swipeDirection: {
          up: 'data-[swipe=end]:animate-[toast-slide-up_200ms_ease-out]',
          right: 'data-[swipe=end]:animate-[toast-slide-right_200ms_ease-out]',
          down: 'data-[swipe=end]:animate-[toast-slide-down_200ms_ease-out]',
          left: 'data-[swipe=end]:animate-[toast-slide-left_200ms_ease-out]'
        }
      },
      compoundVariants: [
        {
          position: ['top-left', 'top-center', 'top-right'],
          class: {
            viewport: 'top-4',
            base: 'top-0 data-[state=open]:animate-[toast-slide-in-from-top_200ms_ease-in-out]'
          }
        },
        {
          position: ['bottom-left', 'bottom-center', 'bottom-right'],
          class: {
            viewport: 'bottom-2',
            base: 'bottom-0 data-[state=open]:animate-[toast-slide-in-from-bottom_200ms_ease-in-out]'
          }
        },
        {
          swipeDirection: ['left', 'right'],
          class: 'data-[swipe=move]:translate-x-(--reka-toast-swipe-move-x) data-[swipe=end]:translate-x-(--reka-toast-swipe-end-x) data-[swipe=cancel]:translate-x-0'
        },
        {
          swipeDirection: ['up', 'down'],
          class: 'data-[swipe=move]:translate-y-(--reka-toast-swipe-move-y) data-[swipe=end]:translate-y-(--reka-toast-swipe-end-y) data-[swipe=cancel]:translate-y-0'
        }
      ],
      defaultVariants: {
        position: 'bottom-right'
      }
    }
  }
})
