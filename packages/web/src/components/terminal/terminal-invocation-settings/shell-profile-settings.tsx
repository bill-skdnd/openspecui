import { Button } from '@/components/button'
import { formatMessage } from '@/lib/i18n/languages'
import { useUiMessages } from '@/lib/i18n/ui-locale-context'
import { terminalInvocationConfigStore } from '@/lib/terminal-invocation-config'
import type {
  TerminalShellDefaults,
  TerminalShellProfile,
} from '@openspecui/core/terminal-invocation'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ShellProfileDialog } from './shell-profile-dialog'

interface ShellProfileSettingsProps {
  shellDefaults: TerminalShellDefaults
  shellProfiles: TerminalShellProfile[]
  defaultShellProfile: TerminalShellProfile
}

export function ShellProfileSettings({
  shellDefaults,
  shellProfiles,
  defaultShellProfile,
}: ShellProfileSettingsProps) {
  const messages = useUiMessages()
  const ti = messages.terminalInvocation
  const [editingShell, setEditingShell] = useState<TerminalShellProfile | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const openAddDialog = () => {
    setEditingShell(null)
    setDialogOpen(true)
  }

  const editShell = (shell: TerminalShellProfile) => {
    setEditingShell(shell)
    setDialogOpen(true)
  }

  const saveShell = (shell: TerminalShellProfile) => {
    terminalInvocationConfigStore.upsertCustomShellProfile(shell)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium">{ti.shells}</h3>
          <p className="text-muted-foreground mt-1 text-xs">
            {formatMessage(ti.effectivePlatformDefault, {
              command: shellDefaults.effectiveDefaultShell.command,
            })}
          </p>
        </div>
        <Button size="sm" onClick={openAddDialog}>
          <Plus className="h-3.5 w-3.5" />
          {ti.addShell}
        </Button>
      </div>

      <div className="border-border divide-border overflow-hidden rounded-md border">
        {shellProfiles.map((shell) => {
          const isDefault = shell.id === defaultShellProfile.id
          const editLabel = formatMessage(ti.editItem, { label: shell.label })
          const removeLabel = formatMessage(ti.removeItem, { label: shell.label })
          return (
            <div
              key={shell.id}
              className="flex min-w-0 items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0"
            >
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium">{shell.label}</span>
                  <span className="text-muted-foreground rounded border px-1.5 py-0.5 text-[10px] uppercase">
                    {shell.source}
                  </span>
                </div>
                <div className="text-muted-foreground truncate text-xs">
                  {shell.command}
                  {shell.args.length > 0 ? ` ${shell.args.join(' ')}` : ''}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant={isDefault ? 'primary' : 'secondary'}
                  activity={isDefault}
                  size="sm"
                  className="px-2 py-1 text-[11px]"
                  onClick={() => terminalInvocationConfigStore.setDefaultShellProfileId(shell.id)}
                >
                  {ti.defaultShellBadge}
                </Button>
                <button
                  type="button"
                  onClick={() => editShell(shell)}
                  className="hover:bg-muted rounded p-1"
                  aria-label={editLabel}
                  title={editLabel}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {shell.source === 'custom' && (
                  <button
                    type="button"
                    onClick={() => terminalInvocationConfigStore.removeCustomShellProfile(shell.id)}
                    className="inline-flex items-center justify-center rounded bg-red-600 p-1 text-white hover:bg-red-700 focus:outline-none focus:ring-1 focus:ring-red-500"
                    aria-label={removeLabel}
                    title={removeLabel}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <ShellProfileDialog
        open={dialogOpen}
        shell={editingShell}
        shellDefaults={shellDefaults}
        onClose={() => setDialogOpen(false)}
        onSave={saveShell}
      />
    </div>
  )
}
