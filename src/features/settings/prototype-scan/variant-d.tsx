// PROTOTYPE (receipt scanning settings), variant D, "One row, steps in a dialog": the page keeps
// one row that says where scanning stands (as C), and the dialog it opens holds the four numbered
// steps on a rail (as B). No Save: a field is kept as it is changed, and closing keeps all.
// Keys: Tab and Shift+Tab move through the fields and so through the steps; Enter in the base URL
// or the key runs Test; when a step is done the keyboard goes to the next one; Escape closes.
import { useEffect, useRef, useState } from 'react'
import { useProto } from '@/shared/prototype-scan/prototype-bar'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { imageFailure, testFailures, type Fake } from './fake-endpoint'
import {
  AdvancedToggle,
  Cleared,
  ConnectionTest,
  EffortField,
  ExtraHeaders,
  ImageTest,
  KeyField,
  ModelField,
  Notes,
  StyleChoice,
  TokenCap,
  UrlField,
} from './fields'
import { Step } from './variant-b'
import { WideDialog } from './wide-dialog'

const label = 'grid content-start gap-1 text-sm text-muted *:text-ink'

export function VariantD({ fake }: { fake: Fake }) {
  const closed = useProto((proto) => proto.flags.closed ?? false)
  const [open, setOpen] = useState(!closed)
  const { url, test, model, image, effort, advanced } = fake.endpoint
  const tested = test === 'passed'
  const ready = tested && image === 'passed'
  const failedTest = test === 'wrong-key' || test === 'no-answer'
  const host = url.replace(/^https?:\/\//, '').split('/')[0]
  const modelRef = useRef<HTMLDivElement>(null)

  // A finished step hands the keyboard to the next one.
  const before = useRef(test)
  useEffect(() => {
    if (before.current === 'checking' && tested) {
      modelRef.current?.querySelector<HTMLElement>('button, select, input')?.focus()
    }
    before.current = test
  }, [test, tested])

  return (
    <SettingGroup title="Receipt scanning">
      <SettingRow name="Scanning endpoint">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span role="status" className="min-w-0 flex-1">
            {ready ? (
              <>
                <b className="text-good">Ready to scan</b> · {host} · {model}
                {effort !== 'Provider default' && ` · ${effort} effort`}
              </>
            ) : failedTest ? (
              <>
                <b className="text-danger">Connection test failed.</b> {testFailures[test]}
              </>
            ) : image === 'failed' ? (
              <>
                <b className="text-danger">Image test failed.</b> {imageFailure}
              </>
            ) : url || fake.endpoint.key ? (
              <span className="text-caution">
                Set up but not tested{host ? ` · ${host}` : ''}
                {tested && !model ? ' · no model chosen' : ''}
              </span>
            ) : (
              <span className="text-muted">Not set up. Receipts are typed by hand.</span>
            )}
          </span>
          <Button onClick={() => setOpen(true)}>{url ? 'Change' : 'Set up'}</Button>
        </span>
      </SettingRow>
      {open && (
        <WideDialog
          title={
            <>
              Scanning endpoint
              <span
                className={cn(
                  'rounded-sm px-1.5 text-xs font-semibold',
                  ready
                    ? 'bg-(--color-success-soft) text-good'
                    : failedTest || image === 'failed'
                      ? 'bg-danger-soft text-danger'
                      : 'bg-tint text-muted',
                )}
              >
                {ready
                  ? 'ready to scan'
                  : failedTest || image === 'failed'
                    ? 'a check failed'
                    : url || fake.endpoint.key
                      ? 'not tested yet'
                      : 'not set up'}
              </span>
            </>
          }
          onClose={() => setOpen(false)}
          footer={
            <>
              <p className="mr-auto hidden flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted lg:flex">
                <Kbd shortcut="tab" /> next field <Kbd shortcut="enter" /> in step 1 runs Test{' '}
                <Kbd shortcut="escape" /> closes, and keeps what is entered
              </p>
              <Button primary={ready} onClick={() => setOpen(false)}>
                {ready ? 'Done' : 'Close'}
              </Button>
            </>
          }
        >
          <ol className="grid">
            <Step number={1} title="The endpoint" status={fake.canTest ? 'done' : 'current'}>
              <form
                className="grid gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (fake.canTest) {
                    fake.test()
                  }
                }}
              >
                <StyleChoice fake={fake} />
                <div className="grid gap-2 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                  <label className={label}>
                    Base URL
                    <UrlField fake={fake} />
                  </label>
                  <label className={label}>
                    Key
                    <KeyField fake={fake} />
                  </label>
                </div>
                <button type="submit" hidden />
              </form>
            </Step>
            <Step
              number={2}
              title="Connection test"
              status={tested ? 'done' : failedTest ? 'failed' : fake.canTest ? 'current' : 'locked'}
              locked="after the base URL and the key"
            >
              <ConnectionTest fake={fake} />
              <Cleared fake={fake} />
            </Step>
            <Step
              number={3}
              title="Model and effort"
              status={!tested ? 'locked' : model ? 'done' : 'current'}
              locked="after the connection test"
            >
              <div ref={modelRef} className="grid gap-2 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <label className={label}>
                  Model
                  <ModelField fake={fake} />
                </label>
                <label className={label}>
                  Effort level
                  <EffortField fake={fake} />
                </label>
              </div>
            </Step>
            <Step
              number={4}
              title="Image test"
              status={
                !tested || !model ? 'locked' : image === 'passed' ? 'done' : image === 'failed' ? 'failed' : 'current'
              }
              locked="after a model is chosen"
              last
            >
              <ImageTest fake={fake} />
            </Step>
          </ol>
          <div className="grid gap-2 border-t border-edge pt-2">
            <AdvancedToggle fake={fake} />
            {advanced && (
              <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <label className={label}>
                  Cap on reply tokens
                  <TokenCap fake={fake} />
                </label>
                <label className={label}>
                  Extra headers
                  <ExtraHeaders fake={fake} />
                </label>
              </div>
            )}
            <Notes />
          </div>
        </WideDialog>
      )}
    </SettingGroup>
  )
}
