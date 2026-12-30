import preview from '../../../../.storybook/preview'
import { Step } from './step'

const meta = preview.meta({
  component: Step,
  parameters: { layout: 'padded' },
  args: { number: 1, title: 'Connection test', status: 'done', children: 'What the step holds' },
})

/** The rail with a step in each of its states. */
export const Rail = meta.story({
  render: () => (
    <ol className="grid max-w-2xl">
      <Step number={1} title="Done" status="done">
        What the step holds
      </Step>
      <Step number={2} title="Current" status="current">
        What the step holds
      </Step>
      <Step number={3} title="Failed" status="failed">
        What the step holds
      </Step>
      <Step number={4} title="Locked" status="locked" after="the step before" last>
        What the step holds
      </Step>
    </ol>
  ),
})
