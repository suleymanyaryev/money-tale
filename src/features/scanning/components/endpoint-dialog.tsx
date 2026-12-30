import { useEffect, useRef, useState } from 'react'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import type { SavedEndpoint, ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Kbd } from '@/shared/ui/kbd'
import { TextField } from '@/shared/ui/text-field'
import type { EndpointTests } from '../hooks/use-endpoint-tests'
import { forModel } from '../logic/effort-levels'
import { endpointSteps, type StepStatus } from '../logic/endpoint-steps'
import { endpointWords } from '../logic/endpoint-words'
import { styleTexts } from '../logic/style-texts'
import { draftField } from '../utils/draft-field'
import { AdvancedSettings } from './advanced-settings'
import { EffortField } from './effort-field'
import { ModelField } from './model-field'
import { Step } from './step'
import { StyleChoice } from './style-choice'
import { TestLine } from './test-line'

const signClasses = {
  none: 'bg-tint text-muted',
  waiting: 'bg-caution-soft text-caution',
  failed: 'bg-danger-soft text-danger',
  ready: 'bg-(--color-success-soft) text-good',
}

/** A test that runs again has no result to show. */
const runningStatus = (status: StepStatus, runs: boolean) =>
  runs && status !== 'locked' ? 'current' : status

type TypedField = 'baseUrl' | 'key' | 'model'

interface EndpointDialogProps {
  endpoint: SavedEndpoint
  tests: EndpointTests
  onClose: () => void
}

export function EndpointDialog({ endpoint, tests, onClose }: EndpointDialogProps) {
  const [draft, setDraft] = useState<{ field: TypedField; text: string }>()
  const [cleared, setCleared] = useState<string>()
  const urlRef = useRef<HTMLInputElement>(null)
  const testRef = useRef<HTMLButtonElement>(null)
  const modelStepRef = useRef<HTMLLIElement>(null)
  const modelRef = useRef<HTMLElement>(null)
  const testAgainRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const { tone, state } = endpointWords(endpoint)
  const steps = endpointSteps(endpoint)
  const { exampleUrl, added } = styleTexts[endpoint.style]

  // The step holds the keyboard until its field is there: the list of models may still be loading.
  useEffect(() => {
    if (document.activeElement === modelStepRef.current) {
      modelRef.current?.focus()
    }
  })

  function firstPlace() {
    if (steps.endpoint === 'current') {
      return urlRef
    }
    if (steps.connection === 'current') {
      return testRef
    }
    if (steps.model === 'current') {
      return modelStepRef
    }
    return steps.image === 'done' ? closeRef : testAgainRef
  }

  function changeConnection(fields: Partial<ScanningEndpoint>, name: string) {
    if (endpoint.connectionTest) {
      setCleared(endpoint.connectionTest.ok ? name : undefined)
    }
    tests.save(fields)
  }

  const typing = (field: TypedField, save: (text: string) => void) =>
    draftField({
      draft: draft?.field === field ? draft.text : undefined,
      setDraft: (text) => setDraft(text === undefined ? undefined : { field, text }),
      saved: endpoint[field],
      onType: (text) => save(text.trim()),
    })
  const shownFields = () => (draft ? { [draft.field]: draft.text.trim() } : {})

  const withModel = (model: string) => forModel(tests.list?.models, model, endpoint.effort)

  async function testConnection() {
    if (tests.connectionRuns) {
      return
    }
    const from = document.activeElement
    const passed = await tests.runConnectionTest(shownFields())
    // Not when the keyboard was moved meanwhile.
    if (passed && document.activeElement === from) {
      modelStepRef.current?.focus()
    }
  }

  function testImage() {
    if (!tests.imageRuns) {
      void tests.runImageTest(shownFields())
    }
  }

  return (
    <Dialog
      wide
      title={
        <span className="flex flex-wrap items-center gap-2">
          Scanning endpoint
          <span className={cn('rounded-sm px-1.5 py-0.5 text-xs font-semibold', signClasses[tone])}>
            {state}
          </span>
        </span>
      }
      initialFocus={firstPlace()}
      onClose={onClose}
      footer={
        <>
          <p className="mr-auto hidden items-center gap-1.5 text-xs lg:flex">
            <Kbd shortcut="enter" /> in the base URL or the key tests <Kbd shortcut="escape" />{' '}
            closes
          </p>
          <Button ref={closeRef} onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <ol className="grid">
        <Step number={1} title="The endpoint" status={steps.endpoint}>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              void testConnection()
            }}
            noValidate
          >
            <StyleChoice
              value={endpoint.style}
              onChange={(style) => changeConnection({ style }, 'API style')}
            />
            <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="grid gap-1">
                <TextField
                  {...typing('baseUrl', (baseUrl) => changeConnection({ baseUrl }, 'base URL'))}
                  ref={urlRef}
                  label="Base URL"
                  type="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={exampleUrl}
                  aria-describedby="base-url-hint"
                />
                <p id="base-url-hint" className="text-xs text-muted">
                  Up to and including the version, as in{' '}
                  <code className="wrap-anywhere">{exampleUrl}</code>. The app adds {added}.
                </p>
              </div>
              <TextField
                {...typing('key', (key) => changeConnection({ key }, 'key'))}
                label="Key"
                type="password"
                autoComplete="off"
              />
            </div>
            {/* The browser sends a form of two fields on Enter only when it has a submit button. */}
            <button type="submit" hidden />
          </form>
        </Step>
        <Step
          number={2}
          title="Connection test"
          status={runningStatus(steps.connection, tests.connectionRuns)}
          after="the base URL and the key"
        >
          <TestLine
            button="Test"
            ref={testRef}
            onTest={() => void testConnection()}
            running={tests.connectionRuns ? 'Asking the endpoint…' : undefined}
            result={endpoint.connectionTest}
            passed="The endpoint answers and did not refuse the key."
          />
          {cleared && !endpoint.connectionTest && !tests.connectionRuns && (
            <p role="status" className="rounded-ui bg-caution-soft px-3 py-1.5 text-caution">
              The {cleared} changed, so the model and both tests were cleared.
            </p>
          )}
        </Step>
        <Step
          ref={modelStepRef}
          onFocus={() => modelRef.current?.focus()}
          number={3}
          title="Model"
          status={steps.model}
          after="the connection test"
        >
          <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <ModelField
              ref={modelRef}
              model={endpoint.model}
              list={tests.list}
              onChoose={(model) => void tests.runImageTest(withModel(model))}
              typed={typing('model', (model) => tests.save(withModel(model)))}
              onTypedEnter={testImage}
            />
            <EffortField
              effort={endpoint.effort}
              model={endpoint.model}
              list={tests.list}
              onChange={(effort) => tests.save({ effort })}
            />
          </div>
        </Step>
        <Step
          number={4}
          title="Image test"
          status={runningStatus(steps.image, tests.imageRuns)}
          after="the model"
          last
        >
          <TestLine
            button="Test again"
            ref={testAgainRef}
            onTest={testImage}
            running={tests.imageRuns ? `Sending a small image to ${endpoint.model}…` : undefined}
            result={endpoint.imageTest}
            passed={`${endpoint.model} reads images.`}
          />
        </Step>
      </ol>
      <AdvancedSettings endpoint={endpoint} onChange={tests.save} />
      <div className="grid gap-1 border-t border-edge pt-3 text-sm text-muted">
        <p>
          A scan sends the photo and the names of your items, products, categories and shops. No
          amount, person or note is sent.
        </p>
        <p>
          The key is kept on this device, where a script of the page could read it. Use a key with a
          low spend limit.
        </p>
        {!isDesktopApp && (
          <p>
            Photos in HEIC are opened with libheif, under the licence{' '}
            <a href="/libheif-licence.txt" target="_blank" rel="noreferrer" className="underline">
              LGPL-3.0
            </a>
            .
          </p>
        )}
      </div>
    </Dialog>
  )
}
