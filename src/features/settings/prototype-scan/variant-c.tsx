// PROTOTYPE (receipt scanning settings), variant C, "One row and a dialog": Settings keeps one row
// that says where scanning stands. The steps are in a dialog, under each other, with the three
// checks as a list at its foot.
import { useState, type ReactNode } from 'react'
import { Check, Circle, X } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { imageFailure, styleNames, testFailures, type Fake } from './fake-endpoint'
import {
  AdvancedToggle,
  Cleared,
  EffortField,
  ExtraHeaders,
  KeyField,
  ModelField,
  Notes,
  Spinner,
  StyleChoice,
  TokenCap,
  UrlField,
} from './fields'

const label = 'grid content-start gap-1 text-sm text-muted *:text-ink'

function CheckLine({ status, children }: { status: 'done' | 'failed' | 'running' | 'waiting'; children: ReactNode }) {
  return (
    <li className={cn('flex items-start gap-2', status === 'waiting' && 'text-muted', status === 'failed' && 'text-danger', status === 'done' && 'text-good')}>
      <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
        {status === 'done' && <Check size={15} aria-hidden />}
        {status === 'failed' && <X size={15} aria-hidden />}
        {status === 'running' && <Spinner />}
        {status === 'waiting' && <Circle size={11} aria-hidden />}
      </span>
      <span>{children}</span>
    </li>
  )
}

export function VariantC({ fake, startOpen }: { fake: Fake; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen)
  const { style, url, test, model, image, effort, advanced } = fake.endpoint
  const tested = test === 'passed'
  const ready = tested && image === 'passed'
  const host = url.replace(/^https?:\/\//, '').split('/')[0]
  return (
    <SettingGroup title="Receipt scanning">
      <SettingRow name="Scanning endpoint">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1">
            {ready ? (
              <>
                <span className="text-good">Ready</span> · {styleNames[style]} · {host} · {model}
                {effort !== 'Provider default' && ` · ${effort} effort`}
              </>
            ) : url ? (
              <span className="text-caution">Not finished: {host}</span>
            ) : (
              <span className="text-muted">Not set up. Receipts are typed by hand.</span>
            )}
          </span>
          <Button onClick={() => setOpen(true)}>{url ? 'Change' : 'Set up'}</Button>
        </span>
      </SettingRow>
      <Notes />
      {open && (
        <Dialog
          title="Scanning endpoint"
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button busy={!fake.canTest || test === 'checking'} onClick={fake.test}>
                Test
              </Button>
              <Button primary={ready} onClick={() => setOpen(false)}>
                {ready ? 'Done' : 'Close'}
              </Button>
            </>
          }
        >
          <StyleChoice fake={fake} />
          <label className={label}>
            Base URL
            <UrlField fake={fake} />
          </label>
          <label className={label}>
            Key
            <KeyField fake={fake} />
          </label>
          <Cleared fake={fake} />
          <div className={cn('grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2', !tested && 'opacity-50')}>
            <label className={label}>
              Model
              {tested ? <ModelField fake={fake} /> : <span className="py-1.5">after the test</span>}
            </label>
            <label className={label}>
              Effort level
              {tested ? <EffortField fake={fake} /> : <span className="py-1.5">after the test</span>}
            </label>
          </div>
          <ul aria-label="Checks" className="grid gap-1 rounded-ui border border-edge bg-surface p-2 text-sm">
            <CheckLine
              status={tested ? 'done' : test === 'checking' ? 'running' : test === 'none' ? 'waiting' : 'failed'}
            >
              {test === 'none' && 'Connection: not tested yet'}
              {test === 'checking' && 'Connection: checking…'}
              {tested && 'The key is valid and the endpoint answers'}
              {(test === 'wrong-key' || test === 'no-answer') && testFailures[test]}
            </CheckLine>
            <CheckLine status={tested && model ? 'done' : 'waiting'}>
              {model ? `Model: ${model}` : 'Model: chosen after the connection test'}
            </CheckLine>
            <CheckLine
              status={image === 'passed' ? 'done' : image === 'running' ? 'running' : image === 'failed' ? 'failed' : 'waiting'}
            >
              {image === 'none' && 'Image test: runs when a model is chosen'}
              {image === 'running' && `Sending a small image to ${model}…`}
              {image === 'passed' && `${model} reads images`}
              {image === 'failed' && imageFailure}
            </CheckLine>
          </ul>
          <AdvancedToggle fake={fake} />
          {advanced && (
            <>
              <label className={label}>
                Cap on reply tokens
                <TokenCap fake={fake} />
              </label>
              <label className={label}>
                Extra headers
                <ExtraHeaders fake={fake} />
              </label>
            </>
          )}
        </Dialog>
      )}
    </SettingGroup>
  )
}
