import { execFileSync } from 'node:child_process'
import { cpus, loadavg } from 'node:os'

/** On battery, macOS slows the processor, and code that did not change goes over the limits. */
export default function checkLaptop() {
  if (process.platform === 'darwin') {
    const power = execFileSync('/usr/bin/pmset', ['-g', 'batt'], { encoding: 'utf8' })
    if (power.includes("'Battery Power'")) {
      throw new Error('The laptop runs on battery, which makes every time wrong. Plug it in.')
    }
  }
  const load = loadavg()[0]!
  if (load > cpus().length / 2) {
    console.warn(
      `The laptop is busy (load ${load.toFixed(1)}), so the times will be too long. Compare them only with a run of the old code taken now.`,
    )
  }
}
