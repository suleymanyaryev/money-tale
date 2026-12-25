import { Select as Base } from '@base-ui/react/select'
import { ChevronDown } from 'lucide-react'
import { useImperativeHandle, type Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import { NativeSelect } from './native-select'
import type { SelectControl, SelectGroup, SelectOption } from './options'
import {
  optionClass,
  OptionContent,
  popupClass,
  popupList,
  PopupKeys,
  takeHighlighted,
} from './popup-parts'
import { useDesktop } from './use-desktop'
import { usePopup } from './use-popup'

interface SelectProps extends SelectControl {
  options: (SelectOption | SelectGroup)[]
  ref?: Ref<HTMLElement>
}

export function Select(props: SelectProps) {
  return useDesktop() ? <DesktopSelect {...props} /> : <NativeSelect {...props} />
}

const optionItem = ({ value, label, detail }: SelectOption) => (
  <Base.Item key={value} value={value} label={label} className={optionClass}>
    <OptionContent detail={detail}>{label}</OptionContent>
  </Base.Item>
)

function DesktopSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
  name,
  disabled,
  ref,
  ...props
}: SelectProps) {
  const { controlRef, popupRef, open, setOpen, closeOnTab } = usePopup<HTMLButtonElement>()
  useImperativeHandle(ref, () => controlRef.current!)
  const chosen = options
    .flatMap((option) => ('options' in option ? option.options : [option]))
    .find((option) => option.value === value)

  return (
    <div className="grid gap-1">
      <Base.Root
        value={value}
        onValueChange={(next) => onChange(next!)}
        open={open}
        onOpenChange={(next) => setOpen(next)}
        name={name}
        disabled={disabled}
        modal={false}
      >
        <Base.Label className="cursor-default">{label}</Base.Label>
        <Base.Trigger
          ref={controlRef}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') {
              return
            }
            // As the browser's own select does in Chrome. A button would open the list.
            event.preventDefault()
            event.currentTarget.form
              ?.querySelector<HTMLButtonElement>('button[type="submit"]')
              ?.click()
          }}
          className="flex min-h-9 min-w-0 items-center justify-between gap-2 rounded-ui border border-field bg-surface px-3 text-left outline-offset-1 outline-accent data-popup-open:outline-2 disabled:opacity-60 aria-invalid:border-danger"
          {...props}
        >
          <span className={cn('truncate', !chosen && 'text-muted')}>
            {chosen?.label ?? placeholder}
          </span>
          <ChevronDown size={14} aria-hidden className="shrink-0 text-muted" />
        </Base.Trigger>
        <Base.Portal>
          <Base.Positioner
            alignItemWithTrigger={false}
            align="start"
            sideOffset={4}
            className="z-50"
          >
            <Base.Popup
              ref={popupRef}
              finalFocus={false}
              onKeyDown={(event) => {
                if (event.key === 'Tab') {
                  // Base UI would keep Shift+Tab on the control.
                  event.preventBaseUIHandler()
                  takeHighlighted(popupRef.current)
                }
                closeOnTab(event)
              }}
              className={popupClass}
            >
              {/* Base UI keeps the closed list in the page, where it would share its name with the control. */}
              <Base.List aria-label={open ? label : undefined} render={popupList}>
                {options.map((option) =>
                  'options' in option ? (
                    <Base.Group key={option.label}>
                      <Base.GroupLabel className="px-3 pt-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
                        {option.label}
                      </Base.GroupLabel>
                      {option.options.map((one) => optionItem(one))}
                    </Base.Group>
                  ) : (
                    optionItem(option)
                  ),
                )}
              </Base.List>
              <PopupKeys />
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
    </div>
  )
}
