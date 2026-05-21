import type { WorkflowPhaseLabels } from '@/lib/i18n/schema'

export interface ChangeWorkflowPhaseInput {
  hasStatus: boolean
  isComplete: boolean
  tasksComplete: boolean
  trackedArtifactStatus: 'done' | 'ready' | 'blocked' | null
}

export interface ChangeWorkflowPhase {
  label: string
  toneClass: string
}

const DEFAULT_WORKFLOW_PHASE_LABELS: WorkflowPhaseLabels = {
  unknown: 'Unknown',
  readyToArchive: 'Ready to Archive',
  draft: 'Draft',
  inExecution: 'In Execution',
}

export function classifyChangeWorkflowPhase(
  params: ChangeWorkflowPhaseInput,
  labels: WorkflowPhaseLabels = DEFAULT_WORKFLOW_PHASE_LABELS
): ChangeWorkflowPhase {
  if (!params.hasStatus) {
    return {
      label: labels.unknown,
      toneClass: 'border-border text-muted-foreground',
    }
  }

  if (params.isComplete && params.tasksComplete) {
    return {
      label: labels.readyToArchive,
      toneClass: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
    }
  }

  if (params.trackedArtifactStatus === 'blocked') {
    return {
      label: labels.draft,
      toneClass: 'border-amber-500/40 text-amber-700 dark:text-amber-300',
    }
  }

  return {
    label: labels.inExecution,
    toneClass: 'border-primary/40 text-primary',
  }
}

export function inferTrackedArtifactStatus(
  artifactStatuses: Array<'done' | 'ready' | 'blocked'>
): 'done' | 'ready' | 'blocked' | null {
  if (artifactStatuses.includes('blocked')) return 'blocked'
  if (artifactStatuses.includes('ready')) return 'ready'
  if (artifactStatuses.includes('done')) return 'done'
  return null
}
