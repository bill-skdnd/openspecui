import { formatMessage } from '@/lib/i18n/languages'
import type { UiMessages } from '@/lib/i18n/schema'
import type { ToolInitState } from '@openspecui/core'

export type InitToolsMode = 'auto' | 'selected' | 'all'
export type InitProfileOverride = 'default' | 'core' | 'custom'
export interface SettingsInitActionState {
  label: string
  disabled: boolean
  title?: string
  helperText: string
}

export type SettingsInitMessages = UiMessages['settingsInit']

export function buildSettingsInitArgs(options: {
  mode: InitToolsMode
  selectedToolIds: readonly string[]
  cliSupportedToolIds: ReadonlySet<string>
  profileOverride: InitProfileOverride
  force: boolean
}): string[] {
  const args = ['init']

  if (options.mode === 'selected') {
    const selectedCliTools = options.selectedToolIds.filter((toolId) =>
      options.cliSupportedToolIds.has(toolId)
    )
    args.push('--tools', selectedCliTools.length > 0 ? selectedCliTools.join(',') : 'none')
  } else if (options.mode === 'all') {
    args.push('--tools', 'all')
  }

  if (options.profileOverride !== 'default') {
    args.push('--profile', options.profileOverride)
  }
  if (options.force) {
    args.push('--force')
  }

  return args
}

export function getToolInitStatus(
  toolStateById: ReadonlyMap<string, ToolInitState>,
  toolId: string
): ToolInitState['status'] {
  return toolStateById.get(toolId)?.status ?? 'uninitialized'
}

export function countSelectedToolActions(
  toolStateById: ReadonlyMap<string, ToolInitState>,
  selectedToolIds: readonly string[]
): { newCount: number; repairCount: number } {
  let newCount = 0
  let repairCount = 0

  for (const toolId of selectedToolIds) {
    const status = getToolInitStatus(toolStateById, toolId)
    if (status === 'partial') {
      repairCount += 1
    } else if (status === 'uninitialized') {
      newCount += 1
    }
  }

  return { newCount, repairCount }
}

export function formatSelectedInitLabel(
  counts: { newCount: number; repairCount: number },
  messages: SettingsInitMessages
): string {
  if (counts.newCount > 0 && counts.repairCount > 0) {
    return formatMessage(messages.selectedNewAndRepair, {
      newCount: String(counts.newCount),
      repairCount: String(counts.repairCount),
    })
  }
  if (counts.newCount > 0) {
    return formatMessage(messages.selectedNewOnly, { newCount: String(counts.newCount) })
  }
  if (counts.repairCount > 0) {
    return formatMessage(messages.selectedRepairOnly, { repairCount: String(counts.repairCount) })
  }
  return messages.selectedDefault
}

export function canAutoInit(detectedToolIds: readonly string[]): boolean {
  return detectedToolIds.length > 0
}

export function getSettingsInitActionState(
  options: {
    mode: InitToolsMode
    selectedLabel: string
    autoInitDisabled: boolean
    hasSelectedToolActions: boolean
  },
  messages: SettingsInitMessages
): SettingsInitActionState {
  if (options.mode === 'auto') {
    if (options.autoInitDisabled) {
      return {
        label: messages.initAutoLabel,
        disabled: true,
        title: messages.initAutoDisabledTitle,
        helperText: messages.initAutoDisabledHelper,
      }
    }
    return {
      label: messages.initAutoLabel,
      disabled: false,
      helperText: messages.initAutoHelper,
    }
  }

  if (options.mode === 'selected') {
    return {
      label: options.selectedLabel,
      disabled: !options.hasSelectedToolActions,
      title: options.hasSelectedToolActions ? undefined : messages.initSelectedNoToolsTitle,
      helperText: messages.initSelectedHelper,
    }
  }

  return {
    label: messages.initAllLabel,
    disabled: false,
    helperText: messages.initAllHelper,
  }
}
