import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react'
import { shortcutLabel } from '@/shared/commands/shortcut'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { highlighted, suggestionKey, type Suggestion } from '@/shared/suggestions/suggestions'
import { showMessage } from '@/shared/undo/undo-store'
import { usePurchases } from '../hooks/use-purchases'
import { dayHeading } from '../logic/days'
import { lastPrice, lastPriceText } from '../logic/last-price'
import type { RateList } from '@/shared/money/list-rate'
import type { MarkerNames } from '../logic/marker-text'
import type { LastUsed } from '../logic/filled-by-name'
import { readQuickLine } from '../logic/quick-line'
import type { ReceiptValues } from '../logic/read-pieces'
import { enterLines, lineAt } from '../logic/several-lines'
import { itemAndProductSuggestions, suggestionsFor, takenText } from '../logic/suggestions'
import { useBatch } from '../stores/batch'
import { isUnsettled, useReceiptSwitch } from '../stores/receipt-switch'
import { setQuickLineText } from '../utils/add-pane-settings'
import { createListName } from '../utils/create-list-name'
import { enterLine } from '../utils/enter-line'
import { clearSelection } from '../utils/grid-selection'
import { offerRate } from '../utils/offer-rate'
import { CreateProduct } from './create-product'
import { LastPriceHint } from './last-price-hint'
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

const examples = [
  ['potato 11.64', 'Item and amount'],
  ['/taxi 20+15+20', 'Taxi, with the sum 55 stored'],
  ['$card 30 ; paid at the door', 'Wallet Card for this line, with a note'],
  ['bread 6 ? date:12-17', 'To finish, on another day'],
  ['@wife chocolate 20', 'For the person Wife'],
  ['#home-ag paint 85', 'Tagged home-ag'],
]

const popoverPlace = 'absolute inset-x-0 bottom-full mb-1'

/** The quick line grows to this many lines, then scrolls. */
const shownLines = 6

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
  const [scrolled, setScrolled] = useState(0)
  const [entering, setEntering] = useState(false)
  const enterWaits = useReceiptSwitch((state) => state.enterWaits)
  const busy = entering || enterWaits
  // Where the arrows put the choice among the suggestions, until the text changes.
  const [moved, setMoved] = useState<number>()
  // Esc closed the suggestions, until the text or the place in it changes.
  const [closed, setClosed] = useState(false)
  // Set once "Create product …" is taken, while its item field has the keyboard.
  const [newProduct, setNewProduct] = useState<string>()
  const batchIsEmpty = useBatch((state) => state.ids.length === 0)
  const read = (line: string) =>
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
  const line = lineAt(text, cursor)
  const reading = read(line.text)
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

  const lineCount = text.split('\n').length
  const typedHint =
    lineCount > 1
      ? 'Enter saves the lines · Esc clears the one with the cursor'
      : 'Enter saves the line · Esc clears it'
  const hint =
    text === ''
      ? `Enter saves a line · ${shortcutLabel('prefix 1')} the list · ${shortcutLabel('prefix 2')} the batch`
      : typedHint

  useLayoutEffect(() => {
    inputRef.current!.setSelectionRange(placed.start, placed.end)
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
    const { saved, left } = await enterLines(entered, read, (draft) =>
      enterLine(draft, receipt !== undefined),
    )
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
    let savedOn: string | undefined
    if (saved.length + left.length > 1) {
      setResult({
        text: firstLeft
          ? `${saved.length} saved, ${left.length} left. ${firstLeft.reason}`
          : `${saved.length} saved`,
        refused: left.length > 0,
      })
    } else if (firstLeft) {
      setResult({ text: `Nothing saved. ${firstLeft.reason}`, refused: true })
    } else if (saved[0] && saved[0].date !== date) {
      savedOn = `Saved on ${dayHeading(saved[0].date)} ${saved[0].date.slice(0, 4)}.`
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
    write(suggestion.name)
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

  function onKeyDown(event: KeyboardEvent) {
    if (busy) {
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
      const chosen = highlight === undefined ? undefined : suggestions[highlight]
      const equalsTyped = chosen?.name.toLowerCase() === typing?.text.trim().toLowerCase()
      if (chosen && (!equalsTyped || chosen.create)) {
        void take(chosen)
      } else {
        void enter(text)
      }
    } else if (event.key === 'Escape' && suggestions.length > 0) {
      setClosed(true)
    } else if (event.key === 'Escape') {
      clearLine()
    }
  }

  return (
    <div className="grid gap-2 border-t border-edge bg-sunk px-5 py-3">
      {batchIsEmpty && !receipt && text === '' && (
        <ul aria-label="Example lines" className="grid gap-1 text-[13px]">
          {examples.map(([line, shows]) => (
            <li key={line} className="flex items-baseline gap-3">
              <code className="w-52 shrink-0 rounded-sm bg-tint px-1.5 py-0.5">{line}</code>
              <span className="text-muted">{shows}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid gap-2">
          <div className="relative grid">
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
              rows={Math.min(lineCount, shownLines)}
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
              onScroll={(event) => setScrolled(event.currentTarget.scrollTop)}
              className={cn(
                'resize-none overflow-x-hidden rounded-ui border border-field bg-surface px-3 py-[9px] text-[15px] leading-6 whitespace-pre',
                // Room for the chip, so a long line is not typed under it. A browser scrolls the text into
                // a padding, but not into a border. The hint draws the edge over it.
                proposal !== undefined && 'border-r-[8rem] border-r-transparent',
              )}
            />
            {priced && last && (
              <LastPriceHint
                typed={line.text}
                linesAbove={text.slice(0, line.start).split('\n').length - 1}
                scrolled={scrolled}
                text={lastPriceText(last, names, priced)}
                proposal={
                  proposal === undefined ? undefined : editableAmount(proposal, priced.currency)
                }
                onTake={takeProposal}
              />
            )}
          </div>
          <p
            role="status"
            className={cn(
              'min-h-4 text-xs',
              result?.refused ? 'font-semibold text-danger' : 'text-muted',
            )}
          >
            {result?.text ?? hint}
          </p>
        </div>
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
    </div>
  )
}
