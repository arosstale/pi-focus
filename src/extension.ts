/**
 * pi-focus — Focus timer for Pi
 * Pomodoro-style. /focus start [min], /focus break, /focus status
 */
import type { ExtensionAPI } from '@anthropic-ai/claude-code'

let focusStart = 0, focusDuration = 25, breakDuration = 5
let timer: ReturnType<typeof setTimeout> | null = null
let sessionsCompleted = 0, isActive = false, onBreak = false

export default function init(pi: ExtensionAPI) {
  function startFocus(mins: number) {
    focusStart = Date.now(); focusDuration = mins; isActive = true; onBreak = false
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      sessionsCompleted++; isActive = false
      pi.sendMessage({ content: `🍅 **Focus session complete!** (${mins}min) Take a ${breakDuration}min break.\n\nSessions today: ${sessionsCompleted}`, display: true }, { triggerTurn: false })
    }, mins * 60000)
  }

  function startBreak() {
    onBreak = true; isActive = false
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      onBreak = false
      pi.sendMessage({ content: `☕ **Break over!** Ready for next focus session. \`/focus start\``, display: true }, { triggerTurn: false })
    }, breakDuration * 60000)
  }

  pi.addCommand({ name: 'focus', description: 'Pomodoro focus timer',
    handler: async (args) => {
      const parts = args.trim().split(/\s+/)
      const sub = parts[0]?.toLowerCase()

      if (sub === 'start') {
        const mins = parseInt(parts[1], 10) || 25
        startFocus(mins)
        pi.sendMessage({ content: `🍅 **Focus started!** ${mins} minutes. Go.`, display: true }, { triggerTurn: false }); return
      }
      if (sub === 'break') {
        startBreak()
        pi.sendMessage({ content: `☕ **Break time!** ${breakDuration} minutes.`, display: true }, { triggerTurn: false }); return
      }
      if (sub === 'stop') {
        if (timer) clearTimeout(timer); isActive = false; onBreak = false
        pi.sendMessage({ content: 'Timer stopped.', display: true }, { triggerTurn: false }); return
      }
      // status
      const elapsed = isActive ? Math.round((Date.now() - focusStart) / 60000) : 0
      const remaining = isActive ? focusDuration - elapsed : 0
      pi.sendMessage({ content: [
        '## Focus',
        isActive ? `🍅 **Focusing** — ${remaining}min remaining (${elapsed}/${focusDuration}min)` :
        onBreak ? `☕ **On break**` : `⏸️ Not active`,
        `Sessions today: ${sessionsCompleted}`,
        '', '/focus start [min] | break | stop'
      ].join('\n'), display: true }, { triggerTurn: false })
    }
  })

  pi.addTool({ name: 'focus_status', description: 'Show focus timer status.',
    parameters: { type: 'object', properties: {} },
    handler: async () => {
      if (isActive) { const r = focusDuration - Math.round((Date.now()-focusStart)/60000); return `Focusing: ${r}min remaining. Sessions: ${sessionsCompleted}` }
      if (onBreak) return `On break. Sessions: ${sessionsCompleted}`
      return `Not active. Sessions: ${sessionsCompleted}`
    }
  })
}
