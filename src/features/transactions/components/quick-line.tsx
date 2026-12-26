import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { shortcutLabel } from '@/shared/commands/shortcut'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { highlighted, suggestionKey, type Suggestion } from '@/shared/suggestions/suggestions'
import { showMessage } from '@/shared/undo/undo-store'
import { usePurchases } from '../hooks/use-purchases'
import { dayHeading } from '../logic/days'
import { examplesKey } from '../logic/form-keys'
import { lastPrice, lastPriceText } from '../logic/last-price'
import type { RateList } from '@/shared/money/list-rate'
import type { MarkerNames } from '../logic/marker-text'
import type { LastUsed } from '../logic/filled-by-name'
import { readQuickLine } from '../logic/quick-line'
import type { ReceiptValues } from '../logic/read-pieces'
import {
  enteredResult,
  enterLines,
  lineAt,
  lineReader,
  marksOf,
  staysText,
} from '../logic/several-lines'
import { itemAndProductSuggestions, suggestionsFor, takenText } from '../logic/suggestions'
import { useEntered } from '../stores/entered'
import { isUnsettled, useReceiptSwitch } from '../stores/receipt-switch'
import { setQuickLineText } from '../utils/add-pane-settings'
import { createListName } from '../utils/create-list-name'
import { enterLine } from '../utils/enter-line'
import { clearSelection } from '../utils/grid-selection'
import { offerRate } from '../utils/offer-rate'
import { CreateProduct } from './create-product'
import { ExampleLines } from './example-lines'
import { LastPriceHint } from './last-price-hint'
import { LineMarks } from './line-marks'
import { LineNotices } from './line-notices'
import { ReadsAs } from './reads-as'

interface QuickLineProps {
  categories: { id: string; name: string; kind: 'expense' | 'income' | null }[]
  /** Every one, archived ones too, because the receipt may keep one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  items: { id: string; name: string }[]
  names: MarkerNames
  lastUsed: LastUsed
  rates: RateList
  date: string
  walletId: string
  /** Missing when no receipt is open. */
  receipt?: ReceiptValues
  today: string
  initialText: string
}

const popoverPlace = 'absolute inset-x-0 bottom-full mb-1'

export function QuickLine({
  categories,
  wallets,
  items,
  names,
  lastUsed,
  rates,
  date,
  walletId,
  receipt,
  today,
  initialText,
}: QuickLineProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState(initialText)
  const [cursor, setCursor] = useState(initialText.length)
  // What to select, mostly just a cursor, once a text the user did not type is on the screen. On
  // opening too, as a browser puts the cursor of a filled textarea at its start.
  const [placed, setPlaced] = useState({ start: initialText.length, end: initialText.length })
  const [result, setResult] = useState<{ text: string; refused: boolean }>()
  // The text is what an entering left, until it is edited.
  const [isLeft, setIsLeft] = useState(false)
  const [scrolled, setScrolled] = useState({ top: 0, left: 0 })
  const [entering, setEntering] = useState(false)
  const enterWaits = useReceiptSwitch((state) => state.enterWaits)
  const busy = entering || enterWaits
  // Where the arrows put the choice among the suggestions, until the text changes.
  const [moved, setMoved] = useState<number>()
  // Esc closed the suggestions, until the text or the place in it changes.
  const [closed, setClosed] = useState(false)
  // Set once "Create product …" is taken, while its item field has the keyboard.
  const [newProduct, setNewProduct] = useState<string>()
  const [examplesOpen, setExamplesOpen] = useState(false)
  const nothingEntered = useEntered((state) => state.ids.length === 0)
  const offersExamples = nothingEntered && !receipt && text === ''
  const examplesRef = useButtonCommand<HTMLButtonElement>(examplesKey, offersExamples)
  // An exception to the rule on useMemo: the reader holds the readings from one render to the
  // next, so that a key press reads one line and not all of them, and the compiler does not keep
  // it. A list or a setting that changes gives a new one.
  const { read, readAll } = useMemo(() => {
    const readOne = (line: string) =>
      readQuickLine({
        text: line,
        categories,
        wallets,
        items,
        ...names,
        ...lastUsed,
        date,
        walletId,
        receipt,
        mainCurrency: rates.main,
        today,
      })
    return { read: readOne, readAll: lineReader(readOne) }
  }, [categories, wallets, items, names, lastUsed, date, walletId, receipt, rates.main, today])
  const lines = readAll(text)
  const line = lineAt(text, cursor)
  const linesAbove = text.slice(0, line.start).split('\n').length - 1
  const { reading } = lines[linesAbove]!
  const marks = marksOf(lines, isLeft ? undefined : linesAbove)
  const { typing, fields } = reading
  const priced = fields && { ...fields.values, currency: fields.currency }
  const purchases = usePurchases(priced?.itemId ?? null, priced?.productId ?? null)
  const last = priced && !priced.refund ? lastPrice(purchases, priced) : undefined
  const lists = {
    items,
    categories,
    offersDebt: !receipt,
    wallets: wallets.filter(({ archived }) => !archived),
    ...names,
  }
  const offered = () =>
    typing!.list === 'item'
      ? itemAndProductSuggestions(typing!.text, { ...lists, ...lastUsed })
      : suggestionsFor(typing!.list, typing!.text, lists, typing!.only)
  const suggestions = typing && !closed ? offered() : []
  const highlight = highlighted(suggestions, moved, typing?.text)
  // Tab belongs to the suggestions while they are open.
  const proposal =
    newProduct === undefined &&
    suggestions.length === 0 &&
    reading.pieces.every(({ kind }) => kind !== 'unreadable')
      ? last?.proposal
      : undefined

  const hint =
    text === ''
      ? `Enter saves a line · ${shortcutLabel('prefix 1')} the list · ${shortcutLabel('prefix 2')} just entered`
      : 'Enter saves · Shift+Enter a new line · Esc clears the line'

  useLayoutEffect(() => {
    const input = inputRef.current!
    input.setSelectionRange(placed.start, placed.start)
    // Chrome scrolls to what a script selected only as the field takes the keyboard, and only to a
    // cursor.
    if (document.activeElement === input) {
      input.blur()
      input.focus()
    }
    input.setSelectionRange(placed.start, placed.end)
  }, [placed])

  const currencyOf = (id: string) => wallets.find((wallet) => wallet.id === id)!.currency

  function change(next: string, nextCursor: number) {
    setText(next)
    void setQuickLineText(next)
    setCursor(nextCursor)
    setResult(undefined)
    setIsLeft(false)
    setMoved(undefined)
    setClosed(false)
    setNewProduct(undefined)
    setExamplesOpen(false)
  }

  function changeAndPlaceCursor(next: string, nextCursor: number) {
    change(next, nextCursor)
    setPlaced({ start: nextCursor, end: nextCursor })
  }

  async function enter(entered: string) {
    if (isUnsettled(useReceiptSwitch.getState())) {
      useReceiptSwitch.setState({ enterWaits: true })
      return
    }
    if (entered.trim() === '') {
      setResult({ text: `Nothing saved. ${read('').cannotSave}`, refused: true })
      return
    }
    setEntering(true)
    const outcome = await enterLines(entered, read, (draft) =>
      enterLine(draft, receipt !== undefined),
    )
    const { saved, left } = outcome
    setEntering(false)
    const firstLeft = left[0]
    if (firstLeft?.text !== entered) {
      change(left.map((kept) => kept.text).join('\n'), 0)
    }
    // The first line that stayed starts the text, so a place in the line is a place in the text.
    const unreadable =
      firstLeft && read(firstLeft.text).pieces.find(({ kind }) => kind === 'unreadable')
    const lineEnd = firstLeft?.text.length ?? 0
    const { start, end } = unreadable ?? { start: lineEnd, end: lineEnd }
    setCursor(start)
    setPlaced({ start, end })
    setIsLeft(left.length > 0)
    const said = enteredResult(outcome)
    if (said) {
      setResult(said)
    }
    let savedOn: string | undefined
    if (saved.length === 1 && left.length === 0 && saved[0]!.date !== date) {
      savedOn = `Saved on ${dayHeading(saved[0]!.date)} ${saved[0]!.date.slice(0, 4)}.`
      showMessage(savedOn)
    }
    for (const transfer of saved) {
      if (transfer.kind !== 'transfer' || transfer.amountIn === null) {
        continue
      }
      const { date: day, fromWalletId, toWalletId, amountOut, amountIn, typedRate } = transfer
      const out = { currency: currencyOf(fromWalletId), amount: amountOut }
      const into = { currency: currencyOf(toWalletId), amount: amountIn }
      offerRate({ date: day, out, into, typedRate }, rates, savedOn)
    }
  }

  const enterWaiting = useEffectEvent(() => void enter(text))
  useEffect(
    () =>
      useReceiptSwitch.subscribe((state) => {
        if (isUnsettled(state) || !state.enterWaits) {
          return
        }
        useReceiptSwitch.setState({ enterWaits: false })
        enterWaiting()
      }),
    [],
  )

  async function take(suggestion: Suggestion) {
    if (suggestion.create === 'product') {
      setNewProduct(suggestion.name)
      return
    }
    const created = suggestion.create
      ? await createListName(suggestion.create, suggestion.name)
      : undefined
    if (created && 'refusal' in created) {
      setResult({ text: `Nothing saved. ${created.refusal}`, refused: true })
      return
    }
    write(suggestion.written ?? suggestion.name)
  }

  function write(suggested: string) {
    // Typing goes on while the name is being made; keep what came after it.
    const after = text.slice(line.end)
    const value = inputRef.current!.value
    const typedSince = value.slice(line.end, value.length - after.length)
    const name = takenText(typing!.list, suggested)
    const taken = `${text.slice(0, line.start + typing!.start)}${name}${typedSince.startsWith(' ') ? '' : ' '}${typedSince}`
    changeAndPlaceCursor(`${taken}${after}`, taken.length)
    inputRef.current?.focus()
  }

  function takeProposal() {
    // A note runs to the end of its line, so the amount goes before it.
    const note = reading.pieces.find(({ kind }) => kind === 'note')
    const at = note ? line.start + note.start : line.end
    const taken = `${text.slice(0, at).trimEnd()} ${editableAmount(proposal!, priced!.currency)}`
    changeAndPlaceCursor(`${taken}${note ? ' ' : ''}${text.slice(at)}`, taken.length)
    inputRef.current?.focus()
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const pasted = event.clipboardData.getData('text').replaceAll(/\r\n?/g, '\n')
    if (busy || !pasted.includes('\n')) {
      return
    }
    event.preventDefault()
    const { selectionStart, selectionEnd } = event.currentTarget
    // The piece that Enter selected is to type over. Pasted lines still go after those left.
    const byEnter = isLeft && selectionStart === placed.start && selectionEnd === placed.end
    const before = byEnter ? text : `${text.slice(0, selectionStart)}${text.slice(selectionEnd)}`
    // Only one line being typed is the start of the first pasted one.
    const startsNew = before.includes('\n') || (isLeft && before === text)
    const all = `${before}${startsNew ? '\n' : ''}${pasted}`
    change(all, all.length)
    void enter(all)
  }

  function clearLine() {
    const before = text.slice(0, line.start)
    const after = text.slice(line.end + 1)
    const next = after === '' ? before.slice(0, -1) : `${before}${after}`
    changeAndPlaceCursor(next, lineAt(next, Math.min(line.start, next.length)).end)
  }

  function takeOrEnter() {
    const chosen = highlight === undefined ? undefined : suggestions[highlight]
    const equalsTyped = chosen?.name.toLowerCase() === typing?.text.trim().toLowerCase()
    if (chosen && (!equalsTyped || chosen.create)) {
      void take(chosen)
    } else {
      void enter(text)
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    // Shift+Enter is the browser's own line break, also while suggestions are open.
    if (busy || (event.key === 'Enter' && event.shiftKey)) {
      return
    }
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take') {
      event.preventDefault()
      void take(suggested.suggestion)
    } else if (proposal !== undefined && event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault()
      takeProposal()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      takeOrEnter()
    } else if (event.key === 'Escape' && suggestions.length > 0) {
      setClosed(true)
    } else if (event.key === 'Escape') {
      clearLine()
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 border-t border-edge bg-sunk px-5 py-3">
      {/* "Reads as" drops below once the quick line would be narrower than 18rem. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <div className="relative grid sm:min-w-72 sm:flex-1">
          {examplesOpen && offersExamples && <ExampleLines />}
          {newProduct !== undefined && (
            <CreateProduct
              name={newProduct}
              lists={lists}
              onCreated={() => write(newProduct)}
              onCancel={(focusMoved) => {
                setNewProduct(undefined)
                if (!focusMoved) {
                  inputRef.current?.focus()
                }
              }}
              className={popoverPlace}
            />
          )}
          {newProduct === undefined && suggestions.length > 0 && (
            <SuggestionPopover
              suggestions={suggestions}
              highlight={highlight}
              onPick={(suggestion) => void take(suggestion)}
              className={popoverPlace}
            />
          )}
          <textarea
            ref={inputRef}
            aria-label="Quick line"
            placeholder="/taxi 20+15+20"
            autoComplete="off"
            // "Reads as" beside it gives the height, and the text scrolls inside it.
            rows={1}
            readOnly={busy}
            value={text}
            onChange={(event) => change(event.target.value, event.target.selectionStart)}
            onSelect={(event) => {
              const { selectionStart } = event.currentTarget
              if (selectionStart === cursor) {
                return
              }
              setCursor(selectionStart)
              setMoved(undefined)
              setClosed(false)
            }}
            onPaste={onPaste}
            onKeyDown={onKeyDown}
            onFocus={clearSelection}
            onScroll={(event) => {
              const { scrollTop, scrollLeft } = event.currentTarget
              setScrolled({ top: scrollTop, left: scrollLeft })
            }}
            className={cn(
              // The left edge is the gutter of the marks, always there so that the text never jumps. A
              // browser scrolls the text into a padding, but not into a border. The marks draw the edge
              // over it.
              'h-full min-h-23 resize-none overflow-x-hidden lg:scrollbar-thin rounded-ui border border-l-[29px] border-field border-l-transparent bg-surface py-[9px] pr-3 pl-0 text-[15px] leading-6 whitespace-pre shadow-sm',
              // Room for the chip, so a long line is not typed under it.
              proposal !== undefined && 'border-r-[8rem] border-r-transparent',
            )}
          />
          <LineMarks marks={marks} scrolled={scrolled} chipRoom={proposal !== undefined} />
          {priced && last && (
            <LastPriceHint
              typed={line.text}
              linesAbove={linesAbove}
              scrolled={scrolled.top}
              text={lastPriceText(last, names, priced)}
              proposal={
                proposal === undefined ? undefined : editableAmount(proposal, priced.currency)
              }
              onTake={takeProposal}
            />
          )}
        </div>
        {/* On a phone the hint and the reasons stay with the quick line, above "Reads as". */}
        {/* It takes the room before the quick line does, up to three columns of 11rem. */}
        <div className="grid min-w-0 max-sm:order-1 sm:max-w-[36.125rem] sm:grow-999 sm:basis-128">
          <ReadsAs
            text={line.text}
            reading={reading}
            wallets={wallets}
            categories={categories}
            items={items}
            names={names}
            rates={rates}
          />
        </div>
        <div className="grid min-w-0 gap-2 sm:basis-full">
          <div className="flex items-baseline gap-3">
            <p
              role="status"
              className={cn(
                'min-h-4 text-xs',
                result?.refused ? 'font-semibold text-danger' : 'text-muted',
              )}
            >
              {result?.text ?? staysText(lines, marks) ?? hint}
            </p>
            {offersExamples && (
              <button
                ref={examplesRef}
                type="button"
                aria-expanded={examplesOpen}
                onClick={() => setExamplesOpen(!examplesOpen)}
                className="relative shrink-0 pr-1.5 text-xs text-anchor underline"
              >
                Examples <KeyPill command={examplesKey.id} place="right" />
              </button>
            )}
          </div>
          <LineNotices text={line.text} reading={reading} />
        </div>
      </div>
    </div>
  )
}
