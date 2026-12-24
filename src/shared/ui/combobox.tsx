import { Combobox as Base } from '@base-ui/react/combobox'
import { ChevronDown } from 'lucide-react'
import { useId, useImperativeHandle, useState, type Ref } from 'react'
import { MatchedText } from './matched-text'
import { NativeSelect } from './native-select'
import type { SelectControl, SelectOption } from './options'
import {
  listClass,
  optionClass,
  OptionContent,
  popupClass,
  PopupKeys,
  takeHighlighted,
} from './popup-parts'
import { useDesktop } from './use-desktop'
import { usePopup } from './use-popup'

interface ComboboxProps extends SelectControl {
  options: SelectOption[]
  ref?: Ref<HTMLElement>
}

/** A select for a long list: the control is a text field, and typing narrows the list. */
export function Combobox(props: ComboboxProps) {
  return useDesktop() ? <DesktopCombobox {...props} /> : <NativeSelect {...props} />
}

function DesktopCombobox({
  label,
  value,
  onChange,
  options,
  placeholder,
  name,
  disabled,
  ref,
  ...props
}: ComboboxProps) {
  const id = useId()
  const { controlRef, popupRef, open, setOpen, closeOnTab } = usePopup<HTMLInputElement>()
  const [typed, setTyped] = useState('')
  useImperativeHandle(ref, () => controlRef.current!)

  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
      <Base.Root
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        isItemEqualToValue={(a, b) => a.value === b.value}
        onValueChange={(option, details) => {
          // Emptying the text shows the whole list again. It does not take the value away.
          if (option) {
            onChange(option.value)
          } else {
            details.cancel()
          }
        }}
        filter={(option, text) => option.label.toLowerCase().includes(text.toLowerCase())}
        autoHighlight
        onInputValueChange={(text, { reason }) => {
          const isTyping = reason === 'input-change'
          setTyped(isTyping ? text.trim() : '')
          if (isTyping) {
            // Base UI opens it only for text that is not empty, and gives the text of the chosen
            // option back only when it closes.
            setOpen(true)
          }
        }}
        open={open}
        onOpenChange={(next) => setOpen(next)}
        name={name}
        disabled={disabled}
      >
        <div className="relative grid">
          <Base.Input
            ref={controlRef}
            id={id}
            placeholder={placeholder}
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => {
              if (!typed) {
                event.currentTarget.select()
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                // A text field would save the form around it.
                event.preventDefault()
                setOpen(true)
              } else if (!open && event.key === 'Escape') {
                // Base UI would take the value away.
                event.preventBaseUIHandler()
              } else if (open && event.key === 'Tab') {
                takeHighlighted(popupRef.current)
                closeOnTab(event)
              }
            }}
            className="min-h-9 min-w-0 truncate rounded-ui border border-field bg-surface pr-8 pl-3 placeholder:text-muted disabled:opacity-60 aria-invalid:border-danger"
            {...props}
          />
          <ChevronDown
            size={14}
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
          />
        </div>
        <Base.Portal>
          <Base.Positioner align="start" sideOffset={4} className="z-50">
            <Base.Popup ref={popupRef} finalFocus={false} className={popupClass}>
              <Base.Empty>
                <p className="px-3 py-2 text-muted">Nothing matches “{typed}”.</p>
              </Base.Empty>
              <Base.List aria-label={label} className={listClass}>
                {(option: SelectOption) => (
                  <Base.Item key={option.value} value={option} className={optionClass}>
                    <OptionContent detail={option.detail}>
                      <MatchedText text={option.label} match={typed} />
                    </OptionContent>
                  </Base.Item>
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
