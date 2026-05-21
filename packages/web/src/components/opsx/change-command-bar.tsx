import { formatMessage } from '@/lib/i18n/languages'
import { useUiMessages } from '@/lib/i18n/ui-locale-context'
import type { OpsxComposeActionId } from '@/lib/opsx-compose'
import type { ChangeStatus } from '@openspecui/core'
import { Archive, CheckCircle, Play, RefreshCw, Rocket, ShieldCheck } from 'lucide-react'

type ComposeActionId = OpsxComposeActionId

interface ChangeCommandBarProps {
  status: ChangeStatus
  selectedArtifactId?: string
  onComposeAction: (actionId: ComposeActionId, artifactId?: string) => void
  onVerify: () => void
  onRefresh: () => void
}

export function ChangeCommandBar({
  status,
  selectedArtifactId,
  onComposeAction,
  onVerify,
  onRefresh,
}: ChangeCommandBarProps) {
  const cv = useUiMessages().changeView
  const readyArtifact = status.artifacts.find((a) => a.status === 'ready')
  const doneSet = new Set(status.artifacts.filter((a) => a.status === 'done').map((a) => a.id))
  const missingApply = status.applyRequires.filter((id) => !doneSet.has(id))

  const buttons: Array<{
    id: ComposeActionId
    label: string
    icon: typeof Play
    artifactId?: string
    disabled: boolean
    hint?: string
  }> = [
    {
      id: 'continue',
      label: cv.continue,
      icon: Play,
      artifactId: selectedArtifactId,
      disabled:
        !selectedArtifactId ||
        status.artifacts.find((a) => a.id === selectedArtifactId)?.status === 'blocked',
      hint: !selectedArtifactId ? cv.hintSelectArtifact : undefined,
    },
    {
      id: 'ff',
      label: cv.fastForward,
      icon: Rocket,
      artifactId: readyArtifact?.id,
      disabled: !readyArtifact,
      hint: !readyArtifact ? cv.hintNoReadyArtifacts : undefined,
    },
    {
      id: 'apply',
      label: cv.apply,
      icon: CheckCircle,
      disabled: missingApply.length > 0,
      hint:
        missingApply.length > 0
          ? formatMessage(cv.hintMissing, { deps: missingApply.join(', ') })
          : undefined,
    },
    {
      id: 'archive',
      label: cv.archive,
      icon: Archive,
      disabled: !status.isComplete,
      hint: !status.isComplete ? cv.hintCompleteFirst : undefined,
    },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      {buttons.map((btn) => {
        const Icon = btn.icon
        return (
          <button
            key={btn.id}
            type="button"
            disabled={btn.disabled}
            onClick={() => onComposeAction(btn.id, btn.artifactId)}
            title={btn.hint}
            className="border-border hover:bg-muted inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon className="h-3.5 w-3.5" />
            {btn.label}
          </button>
        )
      })}
      <button
        type="button"
        onClick={onVerify}
        className="border-border hover:bg-muted inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition"
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        {cv.verify}
      </button>
      <button
        type="button"
        onClick={onRefresh}
        className="border-border hover:bg-muted inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        {cv.refresh}
      </button>
    </div>
  )
}
