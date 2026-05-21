import { Button } from '@/components/button'
import { ButtonGroup, type ButtonGroupOption } from '@/components/button-group'
import { CliTerminal } from '@/components/cli-terminal'
import { CopyablePath } from '@/components/copyable-path'
import { Dialog } from '@/components/dialog'
import { NotificationSettings } from '@/components/notifications/notification-settings'
import { Select, type SelectOption } from '@/components/select'
import { SoundSettingControl } from '@/components/sound-setting-control'
import { Switch } from '@/components/switch'
import { TerminalInvocationSettings } from '@/components/terminal/terminal-invocation-settings'
import { generateTimelineScope, Toc, TocSection, type TocItem } from '@/components/toc'
import { getApiBaseUrl } from '@/lib/api-config'
import {
  prepareBrowserTranslation,
  probeBrowserTranslation,
  type BrowserTranslationStatus,
} from '@/lib/browser-translation'
import {
  CODE_EDITOR_THEME_OPTIONS,
  DEFAULT_CODE_EDITOR_THEME,
  isCodeEditorTheme,
  type CodeEditorTheme,
} from '@/lib/code-editor-theme'
import { formatMessage } from '@/lib/i18n/languages'
import type { UiMessages } from '@/lib/i18n/schema'
import { useUiLocale, useUiMessages } from '@/lib/i18n/ui-locale-context'
import {
  OPSX_AGENT_INVOCATION_MODE_OPTIONS,
  type OpsxAgentInvocationMode,
} from '@/lib/opsx-agent-invocation'
import { isStaticMode } from '@/lib/static-mode'
import { TerminalBellSoundEngine } from '@/lib/terminal-bell-sound-engine'
import {
  GOOGLE_FONT_PRESETS,
  isTerminalRendererEngine,
  TERMINAL_RENDERER_ENGINES,
  terminalController,
  type TerminalRendererEngine,
} from '@/lib/terminal-controller'
import {
  isTerminalThemeId,
  isTerminalThemeMode,
  TERMINAL_THEME_MODE_VALUES,
  TERMINAL_THEME_OPTIONS,
  type TerminalThemeId,
  type TerminalThemeMode,
} from '@/lib/terminal-theme'
import { applyTheme, getStoredTheme, persistTheme, type Theme } from '@/lib/theme'
import { queryClient, trpc, trpcClient } from '@/lib/trpc'
import { useCliRunner } from '@/lib/use-cli-runner'
import { useServerStatus } from '@/lib/use-server-status'
import { useConfigSubscription } from '@/lib/use-subscription'
import {
  DEFAULT_TRANSLATION_CACHE_ENTRY_LIMIT,
  type DocumentTranslationConfig,
  type DocumentTranslationDisplayMode,
} from '@openspecui/core/document-translation'
import { OFFICIAL_APP_BASE_URL } from '@openspecui/core/hosted-app'
import { NotificationSoundSchema } from '@openspecui/core/notifications'
import {
  DEFAULT_BELL_SOUND_ID,
  DEFAULT_NOTIFICATION_SOUND_ID,
  type SoundId,
} from '@openspecui/core/sounds'
import { TerminalBellSoundSchema, type TerminalBellSound } from '@openspecui/core/terminal-audio'
import type { UiDisplayLocale } from '@openspecui/core/ui-localization'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowUp,
  Check,
  CheckCircle,
  Download,
  FolderOpen,
  FolderPlus,
  GitCommitHorizontal,
  Languages,
  LayoutDashboard,
  Link2,
  Loader2,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
  Terminal,
  Unlink2,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  buildSettingsInitArgs,
  canAutoInit,
  countSelectedToolActions,
  formatSelectedInitLabel,
  getSettingsInitActionState,
  getToolInitStatus,
  type InitProfileOverride,
  type InitToolsMode,
} from './settings-init'

function formatExecutePath(command: string, args: readonly string[] = []): string {
  const quote = (token: string): string => {
    if (!token) return '""'
    if (!/[\s"'\\]/.test(token)) return token
    return JSON.stringify(token)
  }
  return [command, ...args].map(quote).join(' ')
}

function formatTranslationCapability(
  capability: BrowserTranslationStatus | null,
  loading: boolean,
  tr: UiMessages['settingsTranslation']
): string {
  if (loading) return tr.capabilityChecking
  if (!capability) return tr.capabilityNotChecked

  switch (capability.availability) {
    case 'available':
      return tr.capabilityReady
    case 'downloadable':
      return tr.capabilityDownloadable
    case 'downloading':
      return tr.capabilityDownloading
    case 'missing':
      return capability.message ?? tr.capabilityMissing
    case 'unavailable':
      return tr.capabilityUnavailable
    case 'error':
      return capability.message ?? tr.capabilityError
  }
}

const DEFAULT_TERMINAL_FONT_SIZE = 13
const DEFAULT_TERMINAL_FONT_FAMILY = ''
const DEFAULT_TERMINAL_CURSOR_BLINK = true
const DEFAULT_TERMINAL_CURSOR_STYLE: TerminalCursorStyle = 'block'
const DEFAULT_TERMINAL_SCROLLBACK = 1000
const DEFAULT_TERMINAL_RENDERER_ENGINE: TerminalRendererEngine = 'xterm'
const DEFAULT_TERMINAL_BELL_VOLUME = 1
const DEFAULT_DASHBOARD_TREND_POINT_LIMIT = 100
const DEFAULT_GIT_DIFF_EAGER_LINE_BUDGET = 1000
const DEFAULT_TRANSLATION_TARGET_LANGUAGE = 'zh'
const DEFAULT_TRANSLATION_DISPLAY_MODE: DocumentTranslationDisplayMode = 'direct'
const DEFAULT_TRANSLATION_CACHE_ENABLED = false

type TerminalCursorStyle = 'block' | 'underline' | 'bar'

function buildSettingsTocItems(labels: UiMessages['settingsToc']): TocItem[] {
  return [
    { id: 'settings-appearance', label: labels.appearance },
    { id: 'settings-display-language', label: labels.displayLanguage },
    { id: 'settings-opsx-invocation', label: labels.opsxInvocation },
    { id: 'settings-terminal', label: labels.terminal },
    { id: 'settings-notifications', label: labels.notifications },
    { id: 'settings-translation', label: labels.translation },
    { id: 'settings-dashboard', label: labels.dashboard },
    { id: 'settings-git-detail', label: labels.gitDetail },
    { id: 'settings-project-directory', label: labels.projectDirectory },
    { id: 'settings-cli-configuration', label: labels.cliConfiguration },
    { id: 'settings-openspec-profile', label: labels.openspecProfile },
    { id: 'settings-api-configuration', label: labels.apiConfiguration },
    { id: 'settings-hosted-app', label: labels.hostedApp },
    { id: 'settings-file-watcher', label: labels.fileWatcher },
    { id: 'settings-init-openspec', label: labels.initOpenspec },
  ]
}

function tocIndex(id: string, items: TocItem[]): number {
  const index = items.findIndex((item) => item.id === id)
  return index === -1 ? 0 : index
}

function FontFamilyEditor({
  value,
  onChange,
  onBlur,
}: {
  value: string
  onChange: (v: string) => void
  onBlur: () => void
}) {
  const st = useUiMessages().settingsTerminal
  const popoverRef = useRef<HTMLDivElement>(null)
  const [customUrl, setCustomUrl] = useState('')

  const append = (entry: string) => {
    const current = value.trim()
    const next = current ? `${current}, ${entry}` : entry
    onChange(next)
  }

  return (
    <div>
      <label className="mb-2 block text-sm font-medium">{st.fontFamily}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={st.fontFamilyPlaceholder}
          className="bg-background border-border text-foreground focus:ring-primary flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-1"
        />
        <button
          type="button"
          popoverTarget="font-family-popover"
          className="border-border hover:bg-muted rounded-md border px-2 py-2 transition-colors"
          aria-label={st.addFontAria}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Popover for presets + custom URL */}
      <div
        id="font-family-popover"
        ref={popoverRef}
        popover="auto"
        className="bg-popover text-popover-foreground border-border m-auto rounded-lg border p-4 shadow-lg backdrop:bg-black/20"
      >
        <div className="w-64 space-y-3">
          <p className="text-sm font-medium">{st.googleFonts}</p>
          <div className="flex flex-wrap gap-1.5">
            {GOOGLE_FONT_PRESETS.map((font) => (
              <button
                key={font}
                type="button"
                onClick={() => {
                  append(font)
                  popoverRef.current?.hidePopover()
                }}
                className="border-border hover:bg-muted rounded-md border px-2 py-1 text-xs transition-colors"
              >
                {font}
              </button>
            ))}
          </div>

          <hr className="border-border" />

          <p className="text-sm font-medium">{st.customFontUrl}</p>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://..."
              className="bg-background border-border text-foreground focus:ring-primary min-w-0 flex-1 rounded-md border px-2 py-1 text-xs focus:outline-none focus:ring-1"
            />
            <button
              type="button"
              onClick={() => {
                const url = customUrl.trim()
                if (url) {
                  append(url)
                  setCustomUrl('')
                  popoverRef.current?.hidePopover()
                }
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-2 py-1 text-xs font-medium transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Settings() {
  const messages = useUiMessages()
  const settingsTocItems = useMemo(
    () => buildSettingsTocItems(messages.settingsToc),
    [messages.settingsToc]
  )
  const st = messages.settingsTerminal
  const so = messages.settingsOpsx
  const common = messages.common
  const tr = messages.settingsTranslation
  const sd = messages.settingsDashboard
  const sg = messages.settingsGit
  const scl = messages.settingsCli
  const sp = messages.settingsProfile
  const sa = messages.settingsApi
  const sha = messages.settingsHostedApp
  const sfw = messages.settingsFileWatcher
  const si = messages.settingsInit
  const sdlg = messages.settingsDialogs
  const ss = messages.settings
  const themeOptions = useMemo(
    () =>
      [
        {
          value: 'light' as const,
          label: (
            <>
              <Sun className="h-3.5 w-3.5" />
              {ss.themeLight}
            </>
          ),
        },
        {
          value: 'dark' as const,
          label: (
            <>
              <Moon className="h-3.5 w-3.5" />
              {ss.themeDark}
            </>
          ),
        },
        {
          value: 'system' as const,
          label: (
            <>
              <Monitor className="h-3.5 w-3.5" />
              {ss.themeSystem}
            </>
          ),
        },
      ] satisfies ButtonGroupOption<Theme>[],
    [ss.themeDark, ss.themeLight, ss.themeSystem]
  )
  const translationDisplayModeOptions = useMemo(
    () =>
      [
        { value: 'direct' as const, label: tr.displayDirect },
        { value: 'bilingual' as const, label: tr.displayBilingual },
      ] satisfies ButtonGroupOption<DocumentTranslationDisplayMode>[],
    [tr.displayBilingual, tr.displayDirect]
  )
  const translationTargetLanguageOptions = useMemo(
    () =>
      [
        { value: 'zh', label: tr.langZh },
        { value: 'en', label: tr.langEn },
        { value: 'ja', label: tr.langJa },
        { value: 'ko', label: tr.langKo },
        { value: 'fr', label: tr.langFr },
        { value: 'de', label: tr.langDe },
        { value: 'es', label: tr.langEs },
      ] satisfies SelectOption<string>[],
    [tr]
  )
  const initToolsModeOptions = useMemo(
    () =>
      [
        { value: 'auto' as const, label: si.initModeAuto },
        { value: 'selected' as const, label: si.initModeSelected },
        { value: 'all' as const, label: si.initModeAll },
      ] satisfies SelectOption<InitToolsMode>[],
    [si]
  )
  const initProfileOverrideOptions = useMemo(
    () =>
      [
        { value: 'default' as const, label: si.profileDefault },
        { value: 'core' as const, label: si.profileCore },
        { value: 'custom' as const, label: si.profileCustom },
      ] satisfies SelectOption<InitProfileOverride>[],
    [si]
  )
  const terminalCursorStyleOptions = useMemo(
    () =>
      [
        { value: 'block' as const, label: st.cursorBlock },
        { value: 'underline' as const, label: st.cursorUnderline },
        { value: 'bar' as const, label: st.cursorBar },
      ] satisfies ButtonGroupOption<TerminalCursorStyle>[],
    [st]
  )
  const { locale: uiLocale, setLocale: setUiLocale } = useUiLocale()
  const [theme, setTheme] = useState<Theme>(getStoredTheme)
  const [codeEditorTheme, setCodeEditorTheme] = useState<CodeEditorTheme>(DEFAULT_CODE_EDITOR_THEME)
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl() || '')
  const [appBaseUrl, setAppBaseUrl] = useState('')
  const [cliCommand, setCliCommand] = useState('')
  const [manualSelectedTools, setManualSelectedTools] = useState<string[]>([])
  const [showInitModal, setShowInitModal] = useState(false)
  const [showInstallModal, setShowInstallModal] = useState(false)
  const [initToolsMode, setInitToolsMode] = useState<InitToolsMode>('auto')
  const [initProfileOverride, setInitProfileOverride] = useState<InitProfileOverride>('default')
  const [initForce, setInitForce] = useState(true)

  const initRunner = useCliRunner()
  const installRunner = useCliRunner()

  const {
    lines: initLines,
    status: initStatus,
    commands: initCommands,
    cancel: cancelInit,
    reset: resetInit,
  } = initRunner

  const initBorderVariant =
    initStatus === 'error' ? 'error' : initStatus === 'success' ? 'success' : 'default'

  const {
    lines: installLines,
    status: installStatus,
    commands: installCommands,
    cancel: cancelInstall,
    reset: resetInstall,
  } = installRunner

  const installBorderVariant =
    installStatus === 'error' ? 'error' : installStatus === 'success' ? 'success' : 'default'

  // 服务器状态（包含项目路径）
  const serverStatus = useServerStatus()

  // In static mode, only show appearance settings
  const inStaticMode = isStaticMode()

  // 订阅配置
  const { data: config } = useConfigSubscription()

  // 嗅探全局 CLI（每次进入 settings 页面都会重新嗅探）
  // Skip in static mode
  const {
    data: cliSniffResult,
    isLoading: isSniffingCli,
    refetch: resniffCli,
  } = useQuery({
    ...trpc.cli.sniffGlobalCli.queryOptions(),
    staleTime: 0,
    gcTime: 0,
    enabled: !inStaticMode,
  })

  // CLI 可用性检查（基于配置或嗅探结果）
  // Skip in static mode
  const {
    data: cliAvailability,
    isLoading: isCheckingCli,
    refetch: recheckCli,
  } = useQuery({
    ...trpc.cli.checkAvailability.queryOptions(),
    enabled: !inStaticMode,
  })
  const { data: effectiveCliCommand, refetch: refetchEffectiveCliCommand } = useQuery({
    ...trpc.config.getEffectiveCliCommand.queryOptions(),
    enabled: !inStaticMode,
  })
  const { data: globalSettings, refetch: refetchGlobalSettings } = useQuery({
    ...trpc.globalSettings.get.queryOptions(),
    enabled: !inStaticMode,
  })
  const { data: translationCacheStats, refetch: refetchTranslationCacheStats } = useQuery({
    ...trpc.translationCache.stats.queryOptions(),
    enabled: !inStaticMode && (config?.translation?.cacheEnabled ?? false),
  })

  // 获取所有工具列表
  // Skip in static mode
  const { data: allTools } = useQuery({
    ...trpc.cli.getAllTools.queryOptions(),
    enabled: !inStaticMode,
  })
  const {
    data: detectedProjectTools,
    isLoading: isLoadingDetectedProjectTools,
    refetch: refetchDetectedProjectTools,
  } = useQuery({
    ...trpc.cli.getDetectedProjectTools.queryOptions(),
    enabled: !inStaticMode,
  })
  const {
    data: opsxProfileState,
    isLoading: isLoadingOpsxProfileState,
    refetch: refetchOpsxProfileState,
  } = useQuery({
    ...trpc.cli.getProfileState.queryOptions(),
    enabled: !inStaticMode,
  })

  const toolInitStateInput = useMemo(() => {
    if (!opsxProfileState?.available || !opsxProfileState.delivery) {
      return null
    }
    return {
      delivery: opsxProfileState.delivery,
      workflows: opsxProfileState.workflows,
    }
  }, [opsxProfileState?.available, opsxProfileState?.delivery, opsxProfileState?.workflows])

  const { data: toolInitStates, refetch: refetchToolInitStates } = useQuery({
    ...trpc.cli.getToolInitStates.queryOptions(
      toolInitStateInput ?? { delivery: 'both', workflows: [] }
    ),
    enabled: !inStaticMode && toolInitStateInput !== null,
  })

  const nativeTools = useMemo(() => allTools?.filter((t) => t.available) ?? [], [allTools])
  const cliSupportedToolIds = useMemo(() => nativeTools.map((t) => t.value), [nativeTools])
  const cliSupportedTools = useMemo(() => new Set(cliSupportedToolIds), [cliSupportedToolIds])
  const cliSupportedToolsKey = useMemo(() => cliSupportedToolIds.join('|'), [cliSupportedToolIds])
  const detectedProjectToolIds = useMemo(
    () => detectedProjectTools?.map((tool) => tool.value) ?? [],
    [detectedProjectTools]
  )
  const toolInitStateById = useMemo(
    () => new Map((toolInitStates ?? []).map((state) => [state.toolId, state])),
    [toolInitStates]
  )
  const initializedToolIds = useMemo(
    () =>
      cliSupportedToolIds.filter(
        (toolId) => getToolInitStatus(toolInitStateById, toolId) === 'initialized'
      ),
    [cliSupportedToolIds, toolInitStateById]
  )
  const initializedToolSet = useMemo(() => new Set(initializedToolIds), [initializedToolIds])
  const initializedToolIdsKey = useMemo(() => initializedToolIds.join('|'), [initializedToolIds])
  const selectableToolIds = useMemo(
    () =>
      cliSupportedToolIds.filter(
        (toolId) => getToolInitStatus(toolInitStateById, toolId) !== 'initialized'
      ),
    [cliSupportedToolIds, toolInitStateById]
  )
  const selectedTools = useMemo(
    () =>
      manualSelectedTools.filter(
        (toolId) => cliSupportedTools.has(toolId) && !initializedToolSet.has(toolId)
      ),
    [cliSupportedTools, initializedToolSet, manualSelectedTools]
  )

  // 同步配置到本地状态（只有用户配置了才显示）
  useEffect(() => {
    if (config?.cli?.command) {
      setCliCommand(formatExecutePath(config.cli.command, config.cli.args ?? []))
    } else {
      setCliCommand('')
    }
  }, [config?.cli?.args, config?.cli?.command])

  const savedCliCommand = useMemo(() => {
    if (!config?.cli?.command) return ''
    return formatExecutePath(config.cli.command, config.cli.args ?? [])
  }, [config?.cli?.args, config?.cli?.command])

  useEffect(() => {
    if (!config?.theme) return
    setTheme(config.theme)
  }, [config?.theme])
  useEffect(() => {
    const nextTheme = config?.codeEditor?.theme
    if (!nextTheme || !isCodeEditorTheme(nextTheme)) return
    setCodeEditorTheme(nextTheme)
  }, [config?.codeEditor?.theme])
  useEffect(() => {
    setAppBaseUrl(config?.appBaseUrl ?? '')
  }, [config?.appBaseUrl])

  // 安装完成后重新嗅探
  const handleInstallSuccess = useCallback(() => {
    resniffCli()
    recheckCli()
    setShowInstallModal(false)
  }, [resniffCli, recheckCli])

  // 计算显示的 placeholder
  const cliPlaceholder = cliSniffResult?.hasGlobal
    ? 'openspec (v' + (cliSniffResult.version || 'detected') + ')'
    : 'npx @fission-ai/openspec'

  useEffect(() => {
    setManualSelectedTools((prev) => {
      const next = prev.filter(
        (toolId) => cliSupportedTools.has(toolId) && !initializedToolSet.has(toolId)
      )
      return prev.length === next.length && prev.every((toolId, index) => toolId === next[index])
        ? prev
        : next
    })
  }, [cliSupportedTools, cliSupportedToolsKey, initializedToolSet, initializedToolIdsKey])

  const selectedToolActionCounts = useMemo(
    () => countSelectedToolActions(toolInitStateById, selectedTools),
    [selectedTools, toolInitStateById]
  )
  const initializedToolsCount = useMemo(
    () => (toolInitStates ?? []).filter((state) => state.status === 'initialized').length,
    [toolInitStates]
  )
  const repairableToolsCount = useMemo(
    () => (toolInitStates ?? []).filter((state) => state.status === 'partial').length,
    [toolInitStates]
  )

  // 打开 init modal
  const startInit = (mode: InitToolsMode) => {
    setInitToolsMode(mode)
    setShowInitModal(true)
  }

  // Modal lifecycle: auto start streams when打开
  // Keep state clean when关闭
  useEffect(() => {
    if (!showInitModal) {
      cancelInit()
      resetInit()
    }
  }, [showInitModal, cancelInit, resetInit])

  const initArgs = useMemo(
    () =>
      buildSettingsInitArgs({
        mode: initToolsMode,
        selectedToolIds: selectedTools,
        cliSupportedToolIds: cliSupportedTools,
        profileOverride: initProfileOverride,
        force: initForce,
      }),
    [cliSupportedTools, initForce, initProfileOverride, initToolsMode, selectedTools]
  )

  useEffect(() => {
    if (!showInitModal) return
    initCommands.replaceAll([{ command: 'openspec', args: initArgs }])
  }, [initArgs, initCommands, showInitModal])

  useEffect(() => {
    if (showInstallModal) {
      installCommands.replaceAll([
        { command: 'npm', args: ['install', '-g', '@fission-ai/openspec'] },
      ])
      installCommands.runAll()
    } else {
      cancelInstall()
      resetInstall()
    }
  }, [showInstallModal, installCommands, cancelInstall, resetInstall])

  useEffect(() => {
    if (initStatus !== 'success') return
    void Promise.allSettled([
      refetchOpsxProfileState(),
      refetchDetectedProjectTools(),
      refetchToolInitStates(),
      recheckCli(),
      resniffCli(),
    ])
  }, [
    initStatus,
    refetchDetectedProjectTools,
    refetchOpsxProfileState,
    refetchToolInitStates,
    recheckCli,
    resniffCli,
  ])

  const isToolInitialized = (toolId: string) =>
    getToolInitStatus(toolInitStateById, toolId) === 'initialized'

  const toggleTool = (toolId: string) => {
    if (!cliSupportedTools.has(toolId) || isToolInitialized(toolId)) return
    setManualSelectedTools((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId]
    )
  }

  const toggleAllTools = () => {
    const allSelectableSelected =
      selectableToolIds.length > 0 &&
      selectableToolIds.every((toolId) => manualSelectedTools.includes(toolId))

    if (allSelectableSelected) {
      setManualSelectedTools([])
      return
    }

    setManualSelectedTools([...selectableToolIds])
  }

  const newToolsCount = selectedToolActionCounts.newCount
  const repairToolsCount = selectedToolActionCounts.repairCount
  const selectedInitLabel = formatSelectedInitLabel(selectedToolActionCounts, si)
  const hasSelectedToolActions = newToolsCount + repairToolsCount > 0
  const isManualToolsMode = initToolsMode === 'selected'
  const autoInitDisabled = isLoadingDetectedProjectTools || !canAutoInit(detectedProjectToolIds)
  const currentInitAction = useMemo(
    () =>
      getSettingsInitActionState(
        {
          mode: initToolsMode,
          selectedLabel: selectedInitLabel,
          autoInitDisabled,
          hasSelectedToolActions,
        },
        si
      ),
    [autoInitDisabled, hasSelectedToolActions, initToolsMode, selectedInitLabel, si]
  )

  const handleCloseInit = () => {
    setShowInitModal(false)
    cancelInit()
    resetInit()
  }

  const handleCloseInstall = () => {
    setShowInstallModal(false)
    cancelInstall()
    resetInstall()
  }

  // 保存 execute-path 配置
  const saveCliCommandMutation = useMutation({
    mutationFn: (command: string) => trpcClient.config.update.mutate({ cli: { command } }),
    onSuccess: async () => {
      await Promise.allSettled([recheckCli(), refetchEffectiveCliCommand(), resniffCli()])
      await Promise.allSettled([
        queryClient.invalidateQueries(trpc.cli.checkAvailability.queryFilter()),
        queryClient.invalidateQueries(trpc.config.getEffectiveCliCommand.queryFilter()),
      ])
    },
  })

  const syncOpsxProjectMutation = useMutation({
    mutationFn: () => trpcClient.cli.execute.mutate({ args: ['update'] }),
    onSuccess: async () => {
      await Promise.allSettled([
        refetchOpsxProfileState(),
        recheckCli(),
        resniffCli(),
        queryClient.invalidateQueries(trpc.cli.checkAvailability.queryFilter()),
      ])
    },
  })

  const setCoreProfileMutation = useMutation({
    mutationFn: () => trpcClient.cli.execute.mutate({ args: ['config', 'profile', 'core'] }),
    onSuccess: async () => {
      await Promise.allSettled([refetchOpsxProfileState()])
    },
  })

  const saveThemeMutation = useMutation({
    mutationFn: (nextTheme: Theme) => trpcClient.config.update.mutate({ theme: nextTheme }),
  })
  const saveCodeEditorThemeMutation = useMutation({
    mutationFn: (nextTheme: CodeEditorTheme) =>
      trpcClient.config.update.mutate({ codeEditor: { theme: nextTheme } }),
  })
  const saveAppBaseUrlMutation = useMutation({
    mutationFn: (nextAppBaseUrl: string) =>
      trpcClient.config.update.mutate({ appBaseUrl: nextAppBaseUrl.trim() }),
  })
  const saveOpsxConfigMutation = useMutation({
    mutationFn: (agentInvocationMode: OpsxAgentInvocationMode) =>
      trpcClient.config.update.mutate({ opsx: { agentInvocationMode } }),
  })

  // Terminal config — seed local state from controller's current config
  const initialConfig = useMemo(() => terminalController.getConfig(), [])

  const [termFontSize, setTermFontSize] = useState(initialConfig.fontSize)
  const [termFontFamily, setTermFontFamily] = useState(initialConfig.fontFamily)
  const [termCursorBlink, setTermCursorBlink] = useState(initialConfig.cursorBlink)
  const [termCursorStyle, setTermCursorStyle] = useState<TerminalCursorStyle>(
    initialConfig.cursorStyle
  )
  const [termScrollback, setTermScrollback] = useState(initialConfig.scrollback)
  const [termUseTheme, setTermUseTheme] = useState<TerminalThemeMode>(initialConfig.useTheme)
  const [termLightTheme, setTermLightTheme] = useState<TerminalThemeId>(initialConfig.lightTheme)
  const [termDarkTheme, setTermDarkTheme] = useState<TerminalThemeId>(initialConfig.darkTheme)
  const [termRendererEngine, setTermRendererEngine] = useState<string>(initialConfig.rendererEngine)
  const [termBellSound, setTermBellSound] = useState<TerminalBellSound>(initialConfig.bellSound)
  const [termBellVolume, setTermBellVolume] = useState(initialConfig.bellVolume)
  const [dashboardTrendPointLimit, setDashboardTrendPointLimit] = useState(100)
  const [gitDiffEagerLineBudget, setGitDiffEagerLineBudget] = useState(1000)
  const [translationEnabled, setTranslationEnabled] = useState(false)
  const [translationTargetLanguage, setTranslationTargetLanguage] = useState(
    DEFAULT_TRANSLATION_TARGET_LANGUAGE
  )
  const [translationDisplayMode, setTranslationDisplayMode] =
    useState<DocumentTranslationDisplayMode>(DEFAULT_TRANSLATION_DISPLAY_MODE)
  const [translationCacheEnabled, setTranslationCacheEnabled] = useState(
    DEFAULT_TRANSLATION_CACHE_ENABLED
  )
  const [translationCacheEntryLimit, setTranslationCacheEntryLimit] = useState(
    DEFAULT_TRANSLATION_CACHE_ENTRY_LIMIT
  )
  const [translationCapability, setTranslationCapability] =
    useState<BrowserTranslationStatus | null>(null)
  const [translationCapabilityLoading, setTranslationCapabilityLoading] = useState(false)
  const [termRendererError, setTermRendererError] = useState<string | null>(null)
  const codeEditorThemeOptions = CODE_EDITOR_THEME_OPTIONS satisfies SelectOption<CodeEditorTheme>[]
  const terminalThemeOptions = TERMINAL_THEME_OPTIONS satisfies SelectOption<TerminalThemeId>[]
  const terminalRendererOptions = useMemo<SelectOption<string>[]>(
    () => [
      ...TERMINAL_RENDERER_ENGINES.map((engine) => ({
        value: engine,
        label: engine === 'ghostty' ? 'ghostty-web' : engine,
      })),
      ...(isTerminalRendererEngine(termRendererEngine)
        ? []
        : [{ value: termRendererEngine, label: `Invalid value: ${termRendererEngine}` }]),
    ],
    [termRendererEngine]
  )
  const isRendererEngineValid = isTerminalRendererEngine(termRendererEngine)
  const terminalBellSoundEngine = useMemo(() => {
    const engine = new TerminalBellSoundEngine()
    engine.init()
    return engine
  }, [])

  // Re-sync local state when controller config changes
  useEffect(
    () => {
      const current = terminalController.getConfig()
      setTermFontSize(current.fontSize)
      setTermFontFamily(current.fontFamily)
      setTermCursorBlink(current.cursorBlink)
      setTermCursorStyle(current.cursorStyle)
      setTermScrollback(current.scrollback)
      setTermUseTheme(current.useTheme)
      setTermLightTheme(current.lightTheme)
      setTermDarkTheme(current.darkTheme)
      setTermRendererEngine(current.rendererEngine)
      setTermBellSound(current.bellSound)
      setTermBellVolume(current.bellVolume)
    },
    [
      /* re-run when entering settings page — captured by loading state transition */
    ]
  )

  useEffect(() => {
    const nextUseTheme = config?.terminal?.useTheme
    if (nextUseTheme && isTerminalThemeMode(nextUseTheme)) {
      setTermUseTheme(nextUseTheme)
    }
  }, [config?.terminal?.useTheme])
  useEffect(() => {
    const nextLightTheme = config?.terminal?.lightTheme
    if (nextLightTheme && isTerminalThemeId(nextLightTheme)) {
      setTermLightTheme(nextLightTheme)
    }
  }, [config?.terminal?.lightTheme])
  useEffect(() => {
    const nextDarkTheme = config?.terminal?.darkTheme
    if (nextDarkTheme && isTerminalThemeId(nextDarkTheme)) {
      setTermDarkTheme(nextDarkTheme)
    }
  }, [config?.terminal?.darkTheme])
  useEffect(() => {
    const nextRenderer = config?.terminal?.rendererEngine
    if (typeof nextRenderer === 'string' && nextRenderer.length > 0) {
      setTermRendererEngine(nextRenderer)
    }
  }, [config?.terminal?.rendererEngine])
  useEffect(() => {
    const result = TerminalBellSoundSchema.safeParse(config?.terminal?.bellSound)
    if (result.success) {
      setTermBellSound(result.data)
    }
  }, [config?.terminal?.bellSound])
  useEffect(() => {
    const nextVolume = config?.terminal?.bellVolume
    if (typeof nextVolume === 'number' && Number.isFinite(nextVolume)) {
      setTermBellVolume(nextVolume)
    }
  }, [config?.terminal?.bellVolume])

  // Apply immediately on local state change (live preview)
  const applyTerminalConfig = useCallback(
    (overrides: {
      fontSize?: number
      fontFamily?: string
      cursorBlink?: boolean
      cursorStyle?: TerminalCursorStyle
      scrollback?: number
      useTheme?: TerminalThemeMode
      lightTheme?: TerminalThemeId
      darkTheme?: TerminalThemeId
      bellSound?: TerminalBellSound
      bellVolume?: number
    }) => {
      terminalController.applyConfig({
        fontSize: overrides.fontSize ?? termFontSize,
        fontFamily: overrides.fontFamily ?? termFontFamily,
        cursorBlink: overrides.cursorBlink ?? termCursorBlink,
        cursorStyle: overrides.cursorStyle ?? termCursorStyle,
        scrollback: overrides.scrollback ?? termScrollback,
        useTheme: overrides.useTheme ?? termUseTheme,
        lightTheme: overrides.lightTheme ?? termLightTheme,
        darkTheme: overrides.darkTheme ?? termDarkTheme,
        bellSound: overrides.bellSound ?? termBellSound,
        bellVolume: overrides.bellVolume ?? termBellVolume,
      })
    },
    [
      termFontSize,
      termFontFamily,
      termCursorBlink,
      termCursorStyle,
      termScrollback,
      termUseTheme,
      termLightTheme,
      termDarkTheme,
      termBellSound,
      termBellVolume,
    ]
  )

  const handleRendererEngineChange = useCallback(async (nextEngine: TerminalRendererEngine) => {
    setTermRendererError(null)
    try {
      await terminalController.setRendererEngine(nextEngine)
      setTermRendererEngine(nextEngine)
    } catch (error) {
      setTermRendererEngine(terminalController.getConfig().rendererEngine)
      setTermRendererError(error instanceof Error ? error.message : String(error))
    }
  }, [])

  const saveTerminalConfigMutation = useMutation({
    mutationFn: (terminal: {
      fontSize?: number
      fontFamily?: string
      cursorBlink?: boolean
      cursorStyle?: TerminalCursorStyle
      scrollback?: number
      useTheme?: TerminalThemeMode
      lightTheme?: TerminalThemeId
      darkTheme?: TerminalThemeId
      rendererEngine?: TerminalRendererEngine
      bellSound?: TerminalBellSound
      bellVolume?: number
    }) => trpcClient.config.update.mutate({ terminal }),
  })
  const saveDashboardConfigMutation = useMutation({
    mutationFn: (trendPointLimit: number) =>
      trpcClient.config.update.mutate({
        dashboard: { trendPointLimit },
      }),
  })
  const saveGitConfigMutation = useMutation({
    mutationFn: (diffEagerLineBudget: number) =>
      trpcClient.config.update.mutate({
        git: { diffEagerLineBudget },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['git'] })
    },
  })
  const saveTranslationConfigMutation = useMutation({
    mutationFn: (translation: Partial<DocumentTranslationConfig>) =>
      trpcClient.config.update.mutate({ translation }),
  })
  const saveGlobalTranslationCacheMutation = useMutation({
    mutationFn: (entryLimit: number) =>
      trpcClient.globalSettings.update.mutate({ translationCache: { entryLimit } }),
  })
  const cleanTranslationCacheMutation = useMutation({
    mutationFn: () => trpcClient.translationCache.clean.mutate(),
  })
  const clearTranslationCacheMutation = useMutation({
    mutationFn: () => trpcClient.translationCache.clear.mutate(),
  })

  useEffect(() => {
    const nextLimit = config?.dashboard?.trendPointLimit
    if (typeof nextLimit === 'number' && Number.isFinite(nextLimit)) {
      setDashboardTrendPointLimit(nextLimit)
    }
  }, [config?.dashboard?.trendPointLimit])
  useEffect(() => {
    const nextBudget = config?.git?.diffEagerLineBudget
    if (typeof nextBudget === 'number' && Number.isFinite(nextBudget)) {
      setGitDiffEagerLineBudget(nextBudget)
    }
  }, [config?.git?.diffEagerLineBudget])
  useEffect(() => {
    setTranslationEnabled(config?.translation?.enabled ?? false)
    setTranslationTargetLanguage(
      config?.translation?.targetLanguage ?? DEFAULT_TRANSLATION_TARGET_LANGUAGE
    )
    setTranslationDisplayMode(config?.translation?.displayMode ?? DEFAULT_TRANSLATION_DISPLAY_MODE)
    setTranslationCacheEnabled(
      config?.translation?.cacheEnabled ?? DEFAULT_TRANSLATION_CACHE_ENABLED
    )
  }, [
    config?.translation?.cacheEnabled,
    config?.translation?.displayMode,
    config?.translation?.enabled,
    config?.translation?.targetLanguage,
  ])
  useEffect(() => {
    setTranslationCacheEntryLimit(
      globalSettings?.translationCache?.entryLimit ?? DEFAULT_TRANSLATION_CACHE_ENTRY_LIMIT
    )
  }, [globalSettings?.translationCache?.entryLimit])

  const savedDashboardTrendPointLimit =
    config?.dashboard?.trendPointLimit ?? DEFAULT_DASHBOARD_TREND_POINT_LIMIT
  const savedGitDiffEagerLineBudget =
    config?.git?.diffEagerLineBudget ?? DEFAULT_GIT_DIFF_EAGER_LINE_BUDGET
  const savedAppBaseUrl = config?.appBaseUrl ?? ''
  const savedTerminalFontFamily = config?.terminal?.fontFamily ?? DEFAULT_TERMINAL_FONT_FAMILY
  const savedTerminalConfig = {
    fontSize: config?.terminal?.fontSize ?? DEFAULT_TERMINAL_FONT_SIZE,
    fontFamily: savedTerminalFontFamily,
    cursorBlink: config?.terminal?.cursorBlink ?? DEFAULT_TERMINAL_CURSOR_BLINK,
    cursorStyle: config?.terminal?.cursorStyle ?? DEFAULT_TERMINAL_CURSOR_STYLE,
    scrollback: config?.terminal?.scrollback ?? DEFAULT_TERMINAL_SCROLLBACK,
    useTheme: config?.terminal?.useTheme ?? 'app',
    lightTheme: config?.terminal?.lightTheme ?? 'default-light',
    darkTheme: config?.terminal?.darkTheme ?? 'default-dark',
    rendererEngine: config?.terminal?.rendererEngine ?? DEFAULT_TERMINAL_RENDERER_ENGINE,
    bellSound: config?.terminal?.bellSound ?? DEFAULT_BELL_SOUND_ID,
    bellVolume: config?.terminal?.bellVolume ?? DEFAULT_TERMINAL_BELL_VOLUME,
  }
  const normalizedTermFontFamily = termFontFamily
    .split(/[,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(', ')
  const terminalConfigSaved =
    termFontSize === savedTerminalConfig.fontSize &&
    normalizedTermFontFamily === savedTerminalConfig.fontFamily &&
    termCursorBlink === savedTerminalConfig.cursorBlink &&
    termCursorStyle === savedTerminalConfig.cursorStyle &&
    termScrollback === savedTerminalConfig.scrollback &&
    termUseTheme === savedTerminalConfig.useTheme &&
    termLightTheme === savedTerminalConfig.lightTheme &&
    termDarkTheme === savedTerminalConfig.darkTheme &&
    termRendererEngine === savedTerminalConfig.rendererEngine &&
    termBellSound === savedTerminalConfig.bellSound &&
    termBellVolume === savedTerminalConfig.bellVolume
  const dashboardTrendPointLimitSaved = dashboardTrendPointLimit === savedDashboardTrendPointLimit
  const gitDiffEagerLineBudgetSaved = gitDiffEagerLineBudget === savedGitDiffEagerLineBudget
  const cliCommandSaved = cliCommand.trim() === savedCliCommand
  const apiUrlApplied = apiUrl === (getApiBaseUrl() || '')
  const appBaseUrlSaved = appBaseUrl.trim() === savedAppBaseUrl
  const savedOpsxAgentInvocationMode = config?.opsx?.agentInvocationMode ?? 'compose'
  const notificationSound = NotificationSoundSchema.parse(
    config?.notifications?.sound ?? DEFAULT_NOTIFICATION_SOUND_ID
  )
  const notificationVolume = config?.notifications?.volume ?? 1
  const systemNotificationsEnabled = config?.notifications?.systemNotificationsEnabled ?? false
  const savedTranslationConfig = {
    enabled: config?.translation?.enabled ?? false,
    targetLanguage: config?.translation?.targetLanguage ?? DEFAULT_TRANSLATION_TARGET_LANGUAGE,
    displayMode: config?.translation?.displayMode ?? DEFAULT_TRANSLATION_DISPLAY_MODE,
    cacheEnabled: config?.translation?.cacheEnabled ?? DEFAULT_TRANSLATION_CACHE_ENABLED,
  }
  const savedTranslationCacheEntryLimit =
    globalSettings?.translationCache?.entryLimit ?? DEFAULT_TRANSLATION_CACHE_ENTRY_LIMIT
  const opsxAgentInvocationModeOptions = useMemo(
    () =>
      OPSX_AGENT_INVOCATION_MODE_OPTIONS.map((option) => ({
        ...option,
        label:
          option.value === 'compose'
            ? messages.opsxInvocation.compose
            : messages.opsxInvocation.command,
        disabled: saveOpsxConfigMutation.isPending,
      })),
    [
      messages.opsxInvocation.command,
      messages.opsxInvocation.compose,
      saveOpsxConfigMutation.isPending,
    ]
  )
  const refreshTranslationCapability = useCallback(
    async (targetLanguage: string, options: { initialize?: boolean } = {}) => {
      setTranslationCapabilityLoading(true)
      const controller = new AbortController()
      try {
        const status = options.initialize
          ? await prepareBrowserTranslation(targetLanguage, controller.signal)
          : await probeBrowserTranslation(targetLanguage)
        setTranslationCapability(status)
      } finally {
        controller.abort()
        setTranslationCapabilityLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (!translationEnabled) return
    void refreshTranslationCapability(translationTargetLanguage, { initialize: true })
  }, [refreshTranslationCapability, translationEnabled, translationTargetLanguage])

  useEffect(() => {
    applyTheme(theme)
    persistTheme(theme)
  }, [theme])

  // Listen for system theme changes
  useEffect(() => {
    if (theme !== 'system') return

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme('system')
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [theme])

  const handleApiUrlChange = () => {
    const currentUrl = new URL(window.location.href)
    if (apiUrl) {
      currentUrl.searchParams.set('api', apiUrl)
    } else {
      currentUrl.searchParams.delete('api')
    }
    window.location.href = currentUrl.toString()
  }
  const [loading, setLoading] = useState(true)
  const uiDisplayLocaleOptions = useMemo(
    (): ButtonGroupOption<UiDisplayLocale>[] => [
      { value: 'en', label: messages.settings.localeEn },
      { value: 'ko', label: messages.settings.localeKo },
    ],
    [messages.settings.localeEn, messages.settings.localeKo]
  )
  useEffect(() => {
    setLoading(false)
  }, [])
  if (loading) {
    return <div className="route-loading animate-pulse">{messages.settings.loading}</div>
  }

  return (
    <div
      className="@container-[size] scrollbar-thin scrollbar-track-transparent h-full min-h-0 overflow-y-auto scroll-smooth"
      style={{ timelineScope: generateTimelineScope(settingsTocItems) } as CSSProperties}
    >
      <div className="toc-page-layout min-h-full gap-6 p-4 [--toc-page-sidebar-min:14rem]">
        <div className="toc-page-content min-w-0 space-y-8">
          <h1 className="font-nav flex items-center gap-2 text-2xl font-bold">
            <SettingsIcon className="h-6 w-6 shrink-0" />
            {messages.settings.title}
          </h1>

          {/* Theme */}
          <TocSection
            id="settings-appearance"
            index={tocIndex('settings-appearance', settingsTocItems)}
            className="space-y-4"
          >
            <h2 className="text-lg font-semibold">{messages.settings.appearance}</h2>
            <div className="border-border rounded-lg border p-4">
              <label className="mb-3 block text-sm font-medium">{messages.settings.theme}</label>
              <ButtonGroup<Theme>
                value={theme}
                onChange={(nextTheme) => {
                  setTheme(nextTheme)
                  saveThemeMutation.mutate(nextTheme)
                }}
                options={themeOptions}
              />
              <div className="border-border/60 mt-4 border-t pt-4">
                <label className="mb-2 block text-sm font-medium">{ss.codeEditorTheme}</label>
                <div className="flex items-center gap-2">
                  <Select
                    value={codeEditorTheme}
                    options={codeEditorThemeOptions}
                    onValueChange={(nextTheme) => {
                      setCodeEditorTheme(nextTheme)
                      if (!inStaticMode) {
                        saveCodeEditorThemeMutation.mutate(nextTheme)
                      }
                    }}
                    ariaLabel={ss.codeEditorTheme}
                    className="w-full"
                    disabled={inStaticMode || saveCodeEditorThemeMutation.isPending}
                  />
                  {saveCodeEditorThemeMutation.isPending ? (
                    <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
                  ) : saveCodeEditorThemeMutation.isSuccess ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : null}
                </div>
                <p className="text-muted-foreground mt-2 text-xs">
                  {messages.settings.codeEditorThemeHelp}
                </p>
              </div>
            </div>
          </TocSection>

          <TocSection
            id="settings-display-language"
            index={tocIndex('settings-display-language', settingsTocItems)}
            className="space-y-4"
          >
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Languages className="h-5 w-5" />
              {messages.settings.displayLanguage}
            </h2>
            <div className="border-border rounded-lg border p-4">
              <p className="text-muted-foreground mb-3 text-sm">
                {messages.settings.displayLanguageDescription}
              </p>
              <ButtonGroup<UiDisplayLocale>
                value={uiLocale}
                onChange={(nextLocale) => {
                  void setUiLocale(nextLocale)
                }}
                options={uiDisplayLocaleOptions}
              />
            </div>
          </TocSection>

          {/* Only show other sections in dynamic mode */}
          {!inStaticMode && (
            <>
              <TocSection
                id="settings-opsx-invocation"
                index={tocIndex('settings-opsx-invocation', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Sparkles className="h-5 w-5" />
                  {messages.settingsToc.opsxInvocation}
                </h2>
                <div className="border-border rounded-lg border p-4">
                  <label className="mb-3 block text-sm font-medium">{so.agentInvocationMode}</label>
                  <ButtonGroup<OpsxAgentInvocationMode>
                    value={savedOpsxAgentInvocationMode}
                    onChange={(mode) => saveOpsxConfigMutation.mutate(mode)}
                    options={opsxAgentInvocationModeOptions}
                  />
                  <p className="text-muted-foreground mt-2 text-xs">{so.unsupportedCommandHint}</p>
                </div>
              </TocSection>

              {/* Terminal Settings */}
              <TocSection
                id="settings-terminal"
                index={tocIndex('settings-terminal', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Terminal className="h-5 w-5" />
                  {messages.settingsToc.terminal}
                </h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <TerminalInvocationSettings />

                  <div>
                    <label className="mb-2 block text-sm font-medium">{st.useTheme}</label>
                    <div className="flex flex-wrap gap-2">
                      <ButtonGroup<TerminalThemeMode>
                        value={termUseTheme}
                        onChange={(nextMode) => {
                          setTermUseTheme(nextMode)
                          applyTerminalConfig({ useTheme: nextMode })
                        }}
                        options={TERMINAL_THEME_MODE_VALUES.map((value) => ({
                          value,
                          disabled: saveTerminalConfigMutation.isPending,
                          label:
                            value === 'app'
                              ? st.themeApp
                              : value === 'system'
                                ? st.themeSystem
                                : value === 'light'
                                  ? st.themeLight
                                  : st.themeDark,
                        }))}
                      />
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs">
                      <code>app</code> {st.useThemeHelpApp} <code>system</code>{' '}
                      {st.useThemeHelpSystem}
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium">{st.lightTheme}</label>
                      <Select
                        value={termLightTheme}
                        options={terminalThemeOptions}
                        onValueChange={(next) => {
                          setTermLightTheme(next)
                          applyTerminalConfig({ lightTheme: next })
                        }}
                        ariaLabel={st.lightTheme}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium">{st.darkTheme}</label>
                      <Select
                        value={termDarkTheme}
                        options={terminalThemeOptions}
                        onValueChange={(next) => {
                          setTermDarkTheme(next)
                          applyTerminalConfig({ darkTheme: next })
                        }}
                        ariaLabel={st.darkTheme}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">{st.rendererEngine}</label>
                    <Select
                      value={termRendererEngine}
                      options={terminalRendererOptions}
                      onValueChange={(next) => {
                        setTermRendererEngine(next)
                        if (isTerminalRendererEngine(next)) {
                          void handleRendererEngineChange(next)
                        } else {
                          setTermRendererError(formatMessage(st.rendererInvalid, { engine: next }))
                        }
                      }}
                      ariaLabel={st.rendererEngine}
                      className="w-full"
                    />
                    {termRendererError ? (
                      <p className="mt-2 text-xs text-red-500">{termRendererError}</p>
                    ) : (
                      <p className="text-muted-foreground mt-2 text-xs">{st.rendererEngineHelp}</p>
                    )}
                    {!isRendererEngineValid && (
                      <p className="mt-2 text-xs text-amber-500">{st.rendererUnsupported}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">{st.bellSound}</label>
                    <SoundSettingControl
                      value={termBellSound}
                      defaultValue={DEFAULT_BELL_SOUND_ID}
                      onValueChange={(next) => {
                        setTermBellSound(next)
                        applyTerminalConfig({ bellSound: next })
                      }}
                      onPreview={(sound?: SoundId) =>
                        void terminalBellSoundEngine.play(sound ?? termBellSound, termBellVolume)
                      }
                      ariaLabel={st.bellSound}
                      previewDisabled={termBellSound === 'silent' || termBellVolume === 0}
                      volume={termBellVolume}
                      onVolumeChange={(nextVolume) => {
                        setTermBellVolume(nextVolume)
                        applyTerminalConfig({ bellVolume: nextVolume })
                      }}
                    />
                  </div>

                  {/* Font Size */}
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      {formatMessage(st.fontSizeLabel, { size: String(termFontSize) })}
                    </label>
                    <input
                      type="range"
                      min={8}
                      max={32}
                      value={termFontSize}
                      onChange={(e) => {
                        const v = Number(e.target.value)
                        setTermFontSize(v)
                        applyTerminalConfig({ fontSize: v })
                      }}
                      className="accent-primary w-full"
                    />
                    <div className="text-muted-foreground flex justify-between text-xs">
                      <span>8</span>
                      <span>32</span>
                    </div>
                  </div>

                  {/* Font Family */}
                  <FontFamilyEditor
                    value={termFontFamily}
                    onChange={(v) => {
                      setTermFontFamily(v)
                      applyTerminalConfig({ fontFamily: v })
                    }}
                    onBlur={() => applyTerminalConfig({ fontFamily: termFontFamily })}
                  />

                  {/* Cursor Style */}
                  <div>
                    <label className="mb-2 block text-sm font-medium">{st.cursorStyle}</label>
                    <ButtonGroup<TerminalCursorStyle>
                      value={termCursorStyle}
                      onChange={(style) => {
                        setTermCursorStyle(style)
                        applyTerminalConfig({ cursorStyle: style })
                      }}
                      options={terminalCursorStyleOptions}
                    />
                  </div>

                  {/* Cursor Blink */}
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">{st.cursorBlink}</label>
                    <Switch
                      checked={termCursorBlink}
                      onCheckedChange={(checked) => {
                        setTermCursorBlink(checked)
                        applyTerminalConfig({ cursorBlink: checked })
                      }}
                      ariaLabel={st.cursorBlink}
                    />
                  </div>

                  {/* Scrollback */}
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      {formatMessage(st.scrollbackLabel, {
                        count: termScrollback.toLocaleString(),
                      })}
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100000}
                      step={1000}
                      value={termScrollback}
                      onChange={(e) => {
                        const v = Number(e.target.value)
                        setTermScrollback(v)
                        applyTerminalConfig({ scrollback: v })
                      }}
                      className="accent-primary w-full"
                    />
                    <div className="text-muted-foreground flex justify-between text-xs">
                      <span>0</span>
                      <span>100,000</span>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end">
                    <Button
                      onClick={() => {
                        saveTerminalConfigMutation.mutate({
                          fontSize: termFontSize,
                          fontFamily: normalizedTermFontFamily,
                          cursorBlink: termCursorBlink,
                          cursorStyle: termCursorStyle,
                          scrollback: termScrollback,
                          useTheme: termUseTheme,
                          lightTheme: termLightTheme,
                          darkTheme: termDarkTheme,
                          rendererEngine: isRendererEngineValid ? termRendererEngine : undefined,
                          bellSound: termBellSound,
                          bellVolume: termBellVolume,
                        })
                      }}
                      disabled={saveTerminalConfigMutation.isPending || !isRendererEngineValid}
                      activity={terminalConfigSaved && isRendererEngineValid}
                    >
                      {saveTerminalConfigMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : terminalConfigSaved ? (
                        <Check className="h-4 w-4" />
                      ) : null}
                      {saveTerminalConfigMutation.isPending
                        ? common.saving
                        : terminalConfigSaved
                          ? common.saved
                          : common.save}
                    </Button>
                  </div>
                </div>
              </TocSection>

              <TocSection
                id="settings-notifications"
                index={tocIndex('settings-notifications', settingsTocItems)}
                className="space-y-4"
              >
                <NotificationSettings
                  sound={notificationSound}
                  volume={notificationVolume}
                  systemNotificationsEnabled={systemNotificationsEnabled}
                />
              </TocSection>

              <TocSection
                id="settings-translation"
                index={tocIndex('settings-translation', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Languages className="h-5 w-5" />
                  {messages.settingsToc.translation}
                </h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <label className="block text-sm font-medium">{tr.enableLabel}</label>
                      <p className="text-muted-foreground mt-1 text-sm">{tr.enableDescription}</p>
                    </div>
                    <Switch
                      checked={translationEnabled}
                      onCheckedChange={(checked) => {
                        setTranslationEnabled(checked)
                        saveTranslationConfigMutation.mutate({ enabled: checked })
                        if (checked) {
                          void refreshTranslationCapability(translationTargetLanguage, {
                            initialize: true,
                          })
                        }
                      }}
                      ariaLabel={tr.enableLabel}
                      disabled={saveTranslationConfigMutation.isPending}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium">{tr.targetLanguage}</label>
                      <Select
                        value={translationTargetLanguage}
                        options={translationTargetLanguageOptions}
                        onValueChange={(targetLanguage) => {
                          setTranslationTargetLanguage(targetLanguage)
                          saveTranslationConfigMutation.mutate({ targetLanguage })
                          if (translationEnabled) {
                            void refreshTranslationCapability(targetLanguage, {
                              initialize: true,
                            })
                          }
                        }}
                        ariaLabel={tr.targetLanguage}
                        disabled={saveTranslationConfigMutation.isPending}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">{tr.displayMode}</label>
                      <ButtonGroup<DocumentTranslationDisplayMode>
                        value={translationDisplayMode}
                        onChange={(displayMode) => {
                          setTranslationDisplayMode(displayMode)
                          saveTranslationConfigMutation.mutate({ displayMode })
                        }}
                        options={translationDisplayModeOptions}
                      />
                    </div>
                  </div>

                  <div className="border-border/60 flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                    {translationCapabilityLoading ? (
                      <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
                    ) : translationCapability?.availability === 'available' ? (
                      <CheckCircle className="h-4 w-4 text-emerald-500" />
                    ) : translationCapability?.availability === 'downloadable' ||
                      translationCapability?.availability === 'downloading' ? (
                      <Download className="h-4 w-4 text-sky-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    )}
                    <span className="text-muted-foreground">
                      {formatTranslationCapability(
                        translationCapability,
                        translationCapabilityLoading,
                        tr
                      )}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void refreshTranslationCapability(translationTargetLanguage, {
                          initialize: translationEnabled,
                        })
                      }
                      disabled={translationCapabilityLoading}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {tr.check}
                    </Button>
                  </div>

                  <div className="border-border/60 space-y-3 border-t pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <label className="block text-sm font-medium">{tr.cacheLabel}</label>
                        <p className="text-muted-foreground mt-1 text-sm">{tr.cacheDescription}</p>
                      </div>
                      <Switch
                        checked={translationCacheEnabled}
                        onCheckedChange={(checked) => {
                          setTranslationCacheEnabled(checked)
                          saveTranslationConfigMutation.mutate({ cacheEnabled: checked })
                          if (checked) void refetchTranslationCacheStats()
                        }}
                        ariaLabel={tr.cacheLabel}
                        disabled={saveTranslationConfigMutation.isPending}
                      />
                    </div>

                    {translationCacheEnabled ? (
                      <div className="grid gap-3 md:grid-cols-[minmax(12rem,1fr)_auto]">
                        <label className="block text-sm font-medium">
                          {tr.entryLimit}
                          <input
                            type="number"
                            min={100}
                            max={200000}
                            step={100}
                            value={translationCacheEntryLimit}
                            onChange={(event) =>
                              setTranslationCacheEntryLimit(Number(event.currentTarget.value))
                            }
                            onBlur={() => {
                              const nextLimit = Math.round(translationCacheEntryLimit)
                              setTranslationCacheEntryLimit(nextLimit)
                              saveGlobalTranslationCacheMutation.mutate(nextLimit, {
                                onSuccess: () => {
                                  void Promise.allSettled([
                                    refetchGlobalSettings(),
                                    refetchTranslationCacheStats(),
                                  ])
                                },
                              })
                            }}
                            className="border-input bg-background mt-2 h-9 w-full rounded-md border px-3 text-sm"
                          />
                        </label>
                        <div className="flex flex-wrap items-end gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              cleanTranslationCacheMutation.mutate(undefined, {
                                onSuccess: () => void refetchTranslationCacheStats(),
                              })
                            }
                            disabled={cleanTranslationCacheMutation.isPending}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {tr.clean}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              clearTranslationCacheMutation.mutate(undefined, {
                                onSuccess: () => void refetchTranslationCacheStats(),
                              })
                            }
                            disabled={clearTranslationCacheMutation.isPending}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {tr.clear}
                          </Button>
                        </div>
                        <p className="text-muted-foreground text-xs md:col-span-2">
                          {translationCacheStats
                            ? formatMessage(tr.cacheStats, {
                                entries: String(translationCacheStats.entries),
                                limit: String(translationCacheStats.entryLimit),
                              })
                            : tr.cacheStatsUnavailable}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {savedTranslationConfig.enabled !== translationEnabled ||
                  savedTranslationConfig.targetLanguage !== translationTargetLanguage ||
                  savedTranslationConfig.displayMode !== translationDisplayMode ||
                  savedTranslationConfig.cacheEnabled !== translationCacheEnabled ||
                  savedTranslationCacheEntryLimit !== translationCacheEntryLimit ? (
                    <p className="text-muted-foreground text-xs">{tr.savingSettings}</p>
                  ) : null}
                </div>
              </TocSection>

              {/* Dashboard Settings */}
              <TocSection
                id="settings-dashboard"
                index={tocIndex('settings-dashboard', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <LayoutDashboard className="h-5 w-5" />
                  {messages.settingsToc.dashboard}
                </h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{sd.trendPointLimit}</label>
                    <p className="text-muted-foreground mb-3 text-sm">{sd.trendDescription}</p>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={20}
                        max={500}
                        step={10}
                        value={dashboardTrendPointLimit}
                        onChange={(e) => {
                          const next = Number(e.target.value)
                          if (Number.isFinite(next)) {
                            setDashboardTrendPointLimit(next)
                          }
                        }}
                        className="bg-background border-border text-foreground focus:ring-primary w-36 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-1"
                      />
                      <Button
                        onClick={() => {
                          const next = Math.max(
                            20,
                            Math.min(500, Math.trunc(dashboardTrendPointLimit || 100))
                          )
                          setDashboardTrendPointLimit(next)
                          saveDashboardConfigMutation.mutate(next)
                        }}
                        disabled={saveDashboardConfigMutation.isPending}
                        activity={dashboardTrendPointLimitSaved}
                      >
                        {saveDashboardConfigMutation.isPending
                          ? common.saving
                          : dashboardTrendPointLimitSaved
                            ? common.saved
                            : common.save}
                      </Button>
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs">{sd.trendRangeHint}</p>
                  </div>
                </div>
              </TocSection>

              <TocSection
                id="settings-git-detail"
                index={tocIndex('settings-git-detail', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <GitCommitHorizontal className="h-5 w-5" />
                  {messages.settingsToc.gitDetail}
                </h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{sg.eagerPatchBudget}</label>
                    <p className="text-muted-foreground mb-3 text-sm">{sg.description}</p>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        max={200000}
                        step={100}
                        value={gitDiffEagerLineBudget}
                        onChange={(e) => {
                          const next = Number(e.target.value)
                          if (Number.isFinite(next)) {
                            setGitDiffEagerLineBudget(next)
                          }
                        }}
                        className="bg-background border-border text-foreground focus:ring-primary w-40 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-1"
                      />
                      <Button
                        onClick={() => {
                          const next = Math.max(
                            0,
                            Math.min(200000, Math.trunc(gitDiffEagerLineBudget || 0))
                          )
                          setGitDiffEagerLineBudget(next)
                          saveGitConfigMutation.mutate(next)
                        }}
                        disabled={saveGitConfigMutation.isPending}
                        activity={gitDiffEagerLineBudgetSaved}
                      >
                        {saveGitConfigMutation.isPending
                          ? common.saving
                          : gitDiffEagerLineBudgetSaved
                            ? common.saved
                            : common.save}
                      </Button>
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs">{sg.lazyHint}</p>
                  </div>
                </div>
              </TocSection>

              {/* Project Directory */}
              <TocSection
                id="settings-project-directory"
                index={tocIndex('settings-project-directory', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">{messages.settingsToc.projectDirectory}</h2>
                <div className="border-border rounded-lg border p-4">
                  <div className="flex items-start gap-2">
                    <FolderOpen className="text-muted-foreground mt-1 h-4 w-4 shrink-0" />
                    {serverStatus.projectDir ? (
                      <CopyablePath path={serverStatus.projectDir} className="flex-1" />
                    ) : (
                      <span className="text-muted-foreground text-sm">{common.loading}</span>
                    )}
                  </div>
                </div>
              </TocSection>

              {/* CLI Configuration */}
              <TocSection
                id="settings-cli-configuration"
                index={tocIndex('settings-cli-configuration', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">{messages.settingsToc.cliConfiguration}</h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  {/* Global CLI Detection */}
                  <div>
                    <label className="mb-2 block text-sm font-medium">{scl.globalDetection}</label>
                    <div className="mb-2 flex items-center gap-2">
                      {isSniffingCli ? (
                        <span className="text-muted-foreground flex items-center gap-2 text-sm">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {scl.detecting}
                        </span>
                      ) : cliSniffResult?.hasGlobal ? (
                        <div className="flex flex-col gap-1">
                          <span className="flex items-center gap-2 text-sm text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            {formatMessage(scl.globalInstalled, {
                              version: cliSniffResult.version ?? '',
                            })}
                          </span>
                          {cliSniffResult.hasUpdate && cliSniffResult.latestVersion && (
                            <span className="flex items-center gap-2 text-sm text-amber-600">
                              <ArrowUp className="h-4 w-4" />
                              {formatMessage(scl.updateAvailable, {
                                version: cliSniffResult.latestVersion,
                              })}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <span className="flex items-center gap-2 text-sm text-yellow-600">
                            <XCircle className="h-4 w-4" />
                            {scl.globalNotFound}
                          </span>
                          {cliSniffResult?.latestVersion && (
                            <span className="text-muted-foreground text-xs">
                              {formatMessage(scl.latestVersion, {
                                version: cliSniffResult.latestVersion,
                              })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {/* 显示安装/更新按钮：当没有全局 CLI 或有更新可用时 */}
                    {!isSniffingCli &&
                      (!cliSniffResult?.hasGlobal || cliSniffResult?.hasUpdate) && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setShowInstallModal(true)}
                            className="bg-primary text-primary-foreground flex items-center gap-2 rounded-md px-3 py-1.5 text-sm hover:opacity-90"
                          >
                            {cliSniffResult?.hasUpdate ? (
                              <>
                                <ArrowUp className="h-4 w-4" />
                                {formatMessage(scl.updateTo, {
                                  version: cliSniffResult.latestVersion ?? '',
                                })}
                              </>
                            ) : (
                              <>
                                <Download className="h-4 w-4" />
                                {scl.installGlobally}
                              </>
                            )}
                          </button>
                          <span className="text-muted-foreground text-xs">{scl.runInstall}</span>
                        </div>
                      )}
                    {cliSniffResult?.error && (
                      <p className="mt-1 text-sm text-red-500">
                        {formatMessage(scl.detectionError, { error: cliSniffResult.error })}
                      </p>
                    )}
                  </div>

                  {/* CLI Command Override */}
                  <div className="border-border border-t pt-3">
                    <label className="mb-2 block text-sm font-medium">{scl.executePath}</label>
                    <p className="text-muted-foreground mb-3 text-sm">
                      {scl.executePathDescription}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cliCommand}
                        onChange={(e) => setCliCommand(e.target.value)}
                        placeholder={cliPlaceholder}
                        className="border-border bg-background text-foreground flex-1 rounded-md border px-3 py-2 font-mono text-sm"
                      />
                      <Button
                        onClick={() => saveCliCommandMutation.mutate(cliCommand)}
                        disabled={saveCliCommandMutation.isPending}
                        activity={cliCommandSaved}
                      >
                        {saveCliCommandMutation.isPending
                          ? common.saving
                          : cliCommandSaved
                            ? common.saved
                            : common.save}
                      </Button>
                    </div>
                    {config?.cli?.command && (
                      <p className="text-muted-foreground mt-2 text-xs">
                        {scl.savedExecutePath}{' '}
                        <code className="bg-muted rounded px-1">
                          {formatExecutePath(config.cli.command, config.cli.args ?? [])}
                        </code>
                      </p>
                    )}
                  </div>

                  {/* CLI Status */}
                  <div className="border-border border-t pt-3">
                    <div className="flex items-center gap-2">
                      <Terminal className="text-muted-foreground h-4 w-4" />
                      <span className="text-sm font-medium">{scl.cliStatus}</span>
                      {isCheckingCli ? (
                        <span className="text-muted-foreground flex items-center gap-1 text-sm">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {scl.checking}
                        </span>
                      ) : cliAvailability?.available ? (
                        <span className="flex items-center gap-1 text-sm text-green-600">
                          <CheckCircle className="h-4 w-4" />
                          {formatMessage(scl.available, {
                            version: cliAvailability.version ? `(${cliAvailability.version})` : '',
                          })}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-sm text-red-600">
                          <XCircle className="h-4 w-4" />
                          {scl.notAvailable}
                        </span>
                      )}
                    </div>
                    {effectiveCliCommand && (
                      <p className="text-muted-foreground ml-6 mt-1 text-sm">
                        {scl.effectivePath}{' '}
                        <code className="bg-muted rounded px-1">{effectiveCliCommand}</code>
                      </p>
                    )}
                    {cliAvailability && !cliAvailability.available && cliAvailability.error && (
                      <p className="text-muted-foreground ml-6 mt-1 text-sm">
                        {cliAvailability.error}
                        <br />
                        {scl.recoverHint}
                      </p>
                    )}
                  </div>
                </div>
              </TocSection>

              {/* OpenSpec Profile & Sync */}
              <TocSection
                id="settings-openspec-profile"
                index={tocIndex('settings-openspec-profile', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">
                  {messages.settingsToc.openspecProfileSync}
                </h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  {isLoadingOpsxProfileState ? (
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {sp.loading}
                    </div>
                  ) : !opsxProfileState?.available ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-red-600">
                        <XCircle className="h-4 w-4" />
                        {sp.unreadable}
                      </div>
                      {opsxProfileState?.error && (
                        <p className="text-muted-foreground text-xs">{opsxProfileState.error}</p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="border-border bg-muted/30 rounded-md border px-3 py-2">
                          <div className="text-muted-foreground text-xs">{sp.profile}</div>
                          <div className="mt-1 text-sm font-medium">{opsxProfileState.profile}</div>
                        </div>
                        <div className="border-border bg-muted/30 rounded-md border px-3 py-2">
                          <div className="text-muted-foreground text-xs">{sp.delivery}</div>
                          <div className="mt-1 text-sm font-medium">
                            {opsxProfileState.delivery}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-muted-foreground mb-1 text-xs">{sp.workflows}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {opsxProfileState.workflows.length > 0 ? (
                            opsxProfileState.workflows.map((workflow) => (
                              <span
                                key={workflow}
                                className="border-border bg-muted rounded border px-1.5 py-0.5 text-xs"
                              >
                                {workflow}
                              </span>
                            ))
                          ) : (
                            <span className="text-muted-foreground text-xs">{sp.none}</span>
                          )}
                        </div>
                      </div>

                      <div className="border-border flex flex-wrap items-center gap-2 border-t pt-3">
                        {opsxProfileState.driftStatus === 'drift' ? (
                          <span className="flex items-center gap-1.5 text-sm text-amber-600">
                            <AlertTriangle className="h-4 w-4" />
                            {sp.drift}
                          </span>
                        ) : opsxProfileState.driftStatus === 'in-sync' ? (
                          <span className="flex items-center gap-1.5 text-sm text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            {sp.inSync}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            {sp.driftUnavailable}
                          </span>
                        )}
                        {opsxProfileState.warningText && (
                          <span className="text-muted-foreground text-xs">
                            {opsxProfileState.warningText}
                          </span>
                        )}
                      </div>

                      <div className="border-border flex flex-wrap items-center gap-2 border-t pt-3">
                        <button
                          type="button"
                          onClick={() => syncOpsxProjectMutation.mutate()}
                          disabled={syncOpsxProjectMutation.isPending}
                          className="bg-primary text-primary-foreground inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm disabled:opacity-50"
                        >
                          {syncOpsxProjectMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                          {sp.runUpdate}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCoreProfileMutation.mutate()}
                          disabled={setCoreProfileMutation.isPending}
                          className="border-border hover:bg-muted inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
                        >
                          {setCoreProfileMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                          {sp.setCore}
                        </button>
                        <button
                          type="button"
                          onClick={() => void refetchOpsxProfileState()}
                          className="border-border hover:bg-muted inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
                        >
                          <RefreshCw className="h-4 w-4" />
                          {sp.refreshState}
                        </button>
                      </div>

                      <p className="text-muted-foreground text-xs">{sp.updateNote}</p>

                      <p className="text-muted-foreground text-xs">{sp.profileEditNote}</p>
                    </>
                  )}
                </div>
              </TocSection>

              {/* API Configuration */}
              <TocSection
                id="settings-api-configuration"
                index={tocIndex('settings-api-configuration', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">{messages.settingsToc.apiConfiguration}</h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{sa.serverUrl}</label>
                    <p className="text-muted-foreground mb-3 text-sm">{sa.description}</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={apiUrl}
                        onChange={(e) => setApiUrl(e.target.value)}
                        placeholder={window.location.origin}
                        className="border-border bg-background text-foreground flex-1 rounded-md border px-3 py-2"
                      />
                      <Button onClick={handleApiUrlChange} activity={apiUrlApplied}>
                        {apiUrlApplied ? sa.applied : sa.apply}
                      </Button>
                    </div>
                    {getApiBaseUrl() && (
                      <p className="text-muted-foreground mt-2 text-sm">
                        {sa.current}{' '}
                        <code className="bg-muted rounded px-1">{getApiBaseUrl()}</code>
                      </p>
                    )}
                  </div>
                </div>
              </TocSection>

              <TocSection
                id="settings-hosted-app"
                index={tocIndex('settings-hosted-app', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">{messages.settingsToc.hostedApp}</h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{sha.baseUrl}</label>
                    <p className="text-muted-foreground mb-3 text-sm">{sha.description}</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={appBaseUrl}
                        onChange={(e) => setAppBaseUrl(e.target.value)}
                        placeholder={OFFICIAL_APP_BASE_URL}
                        className="border-border bg-background text-foreground flex-1 rounded-md border px-3 py-2"
                      />
                      <Button
                        onClick={() => saveAppBaseUrlMutation.mutate(appBaseUrl)}
                        disabled={saveAppBaseUrlMutation.isPending}
                        activity={appBaseUrlSaved}
                      >
                        {saveAppBaseUrlMutation.isPending
                          ? common.saving
                          : appBaseUrlSaved
                            ? common.saved
                            : common.save}
                      </Button>
                    </div>
                    <p className="text-muted-foreground mt-2 text-sm">
                      {sha.effectiveDefault}
                      <code className="bg-muted rounded px-1">
                        {savedAppBaseUrl || OFFICIAL_APP_BASE_URL}
                      </code>
                    </p>
                  </div>
                </div>
              </TocSection>

              {/* File Watcher Info */}
              <TocSection
                id="settings-file-watcher"
                index={tocIndex('settings-file-watcher', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">{messages.settingsToc.fileWatcher}</h2>
                <div className="border-border rounded-lg border p-4">
                  <p className="text-muted-foreground mb-3 text-sm">{sfw.description}</p>
                  <div className="flex items-center gap-2 text-sm">
                    <Link2 className="h-4 w-4 text-green-500" />
                    <span>{sfw.enabled}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm">
                    <Unlink2 className="h-4 w-4 text-yellow-500" />
                    <span>{sfw.disabled}</span>
                  </div>
                  <p className="text-muted-foreground mt-3 text-sm">{sfw.disableHint}</p>
                </div>
              </TocSection>

              {/* Initialize OpenSpec */}
              <TocSection
                id="settings-init-openspec"
                index={tocIndex('settings-init-openspec', settingsTocItems)}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold">{messages.settingsToc.initOpenspec}</h2>
                <div className="border-border space-y-4 rounded-lg border p-4">
                  <p className="text-muted-foreground text-sm">{si.description}</p>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium">{si.initMode}</span>
                      <Select
                        value={initToolsMode}
                        options={initToolsModeOptions}
                        onValueChange={setInitToolsMode}
                        ariaLabel={si.initMode}
                        className="w-full"
                      />
                      <p className="text-muted-foreground text-xs">{si.initModeHint}</p>
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-sm font-medium">{si.profileOverride}</span>
                      <Select
                        value={initProfileOverride}
                        options={initProfileOverrideOptions}
                        onValueChange={setInitProfileOverride}
                        ariaLabel={si.profileOverride}
                        className="w-full"
                      />
                      <p className="text-muted-foreground text-xs">{si.profileOverrideHint}</p>
                    </label>
                  </div>
                  {/* Tool Selection */}
                  <div className={`space-y-4 ${isManualToolsMode ? '' : 'opacity-60'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <label className="text-sm font-medium">{si.aiTools}</label>
                        <p className="text-muted-foreground text-sm">{si.aiToolsHint}</p>
                      </div>
                      <button
                        onClick={toggleAllTools}
                        disabled={!isManualToolsMode}
                        className="text-primary shrink-0 text-xs hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {selectedTools.length > 0 &&
                        selectedTools.length === selectableToolIds.length
                          ? si.deselectAll
                          : si.selectAll}
                      </button>
                    </div>

                    <div>
                      <p className="text-muted-foreground mb-2 text-xs font-medium">
                        {si.nativeProviders}
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                        {nativeTools.map((tool) => {
                          const status = getToolInitStatus(toolInitStateById, tool.value)
                          const initialized = status === 'initialized'
                          const repairable = status === 'partial'
                          const selected = selectedTools.includes(tool.value)
                          const legacyCommandWorkflows =
                            toolInitStateById.get(tool.value)?.legacyCommandWorkflows ?? []
                          const statusTitle = initialized
                            ? legacyCommandWorkflows.length > 0
                              ? formatMessage(si.toolInitializedLegacy, {
                                  workflows: legacyCommandWorkflows.join(', '),
                                })
                              : si.toolInitializedExact
                            : repairable
                              ? si.toolPartial
                              : si.toolUninitialized
                          return (
                            <button
                              key={tool.value}
                              onClick={() => toggleTool(tool.value)}
                              disabled={initialized || !isManualToolsMode}
                              title={statusTitle}
                              className={`flex min-w-0 items-center gap-1.5 rounded border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                                initialized
                                  ? 'cursor-not-allowed border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : repairable
                                    ? 'text-foreground border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/15'
                                    : selected
                                      ? 'border-primary bg-primary/10 text-primary'
                                      : 'border-border hover:bg-muted'
                              }`}
                            >
                              <span className="min-w-0 flex-1 truncate">{tool.name}</span>
                              {initialized ? (
                                <CheckCircle className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-300" />
                              ) : repairable ? (
                                <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-300" />
                              ) : selected ? (
                                <Check className="h-3 w-3 shrink-0" />
                              ) : null}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-emerald-500/50" />
                        {formatMessage(si.initializedCount, {
                          count: String(initializedToolsCount),
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-amber-500/50" />
                        {formatMessage(si.repairCount, {
                          count: String(repairableToolsCount),
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="bg-primary/50 h-2 w-2 rounded-full" />
                        {formatMessage(si.selectedCount, {
                          count: String(selectedTools.length),
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="border-border flex flex-row flex-wrap gap-2.5 border-t pt-3 md:flex-nowrap">
                    {/*md:grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:items-start md:gap-4*/}
                    <button
                      onClick={() => startInit(initToolsMode)}
                      disabled={currentInitAction.disabled}
                      title={currentInitAction.title}
                      className="bg-primary text-primary-foreground inline-flex grow-0 items-start justify-start gap-2 self-start rounded-md px-3.5 py-2 text-[13px] font-medium leading-5 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 md:min-w-0 md:max-w-none md:text-balance"
                    >
                      <FolderPlus className="mt-1 h-4 w-4 shrink-0" />
                      {currentInitAction.label}
                    </button>
                    <label className="border-border bg-background/50 flex min-w-0 flex-col gap-1 rounded-md border px-3 py-2">
                      <span className="flex flex-wrap items-center justify-between gap-3">
                        <span className="break-word text-xs font-medium leading-4">
                          {si.forceInit}
                        </span>
                        <Switch
                          checked={initForce}
                          onCheckedChange={setInitForce}
                          ariaLabel={si.forceInit}
                        />
                      </span>
                      <span className="text-muted-foreground text-[11px] leading-4">
                        {si.forceInitHint}
                      </span>
                    </label>
                  </div>
                  <p className="text-muted-foreground text-xs">{currentInitAction.helperText}</p>
                </div>
              </TocSection>
            </>
          )}

          {/* Init Terminal Dialog - only in dynamic mode */}
          {!inStaticMode && (
            <>
              <Dialog
                open={showInitModal}
                onClose={handleCloseInit}
                bodyClassName="max-h-[70vh]"
                borderVariant={initBorderVariant}
                title={
                  <div className="flex items-center gap-2">
                    <Terminal className="h-4 w-4" />
                    <span className="font-semibold">{sdlg.initTitle}</span>
                  </div>
                }
                footer={
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCloseInit}
                      className="bg-muted hover:bg-muted/80 rounded-md px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={initStatus === 'running'}
                    >
                      {sdlg.close}
                    </button>
                    {initStatus !== 'success' && (
                      <button
                        onClick={() => initCommands.runAll()}
                        className="bg-primary text-primary-foreground rounded-md px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={
                          initStatus === 'running' ||
                          (initToolsMode === 'selected' && !hasSelectedToolActions)
                        }
                      >
                        {initStatus === 'running' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          sdlg.runInit
                        )}
                      </button>
                    )}
                  </div>
                }
              >
                <CliTerminal lines={initLines} />
              </Dialog>

              {/* Install / Update CLI Dialog */}
              <Dialog
                open={showInstallModal}
                onClose={handleCloseInstall}
                bodyClassName="max-h-[70vh]"
                borderVariant={installBorderVariant}
                title={
                  <div className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    <span className="font-semibold">
                      {cliSniffResult?.hasUpdate ? sdlg.updateCli : sdlg.installCli}
                    </span>
                  </div>
                }
                footer={
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCloseInstall}
                      className="bg-muted hover:bg-muted/80 rounded-md px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={installStatus === 'running'}
                    >
                      {sdlg.close}
                    </button>
                    <button
                      onClick={() => {
                        handleCloseInstall()
                        handleInstallSuccess()
                      }}
                      className="bg-primary text-primary-foreground rounded-md px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={installStatus !== 'success'}
                    >
                      {sdlg.reDetectCli}
                    </button>
                  </div>
                }
              >
                <CliTerminal lines={installLines} />

                {installStatus === 'success' && (
                  <div className="border-border bg-muted/40 mt-3 rounded border px-3 py-2 text-sm">
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="h-4 w-4" />
                      {cliSniffResult?.hasUpdate
                        ? formatMessage(sdlg.cliUpdated, {
                            version: cliSniffResult?.latestVersion ?? '',
                          })
                        : sdlg.cliInstalled}
                    </div>
                    <p className="text-muted-foreground text-xs">{sdlg.cliInstallHint}</p>
                  </div>
                )}
              </Dialog>
            </>
          )}
        </div>
        <Toc items={settingsTocItems} className="toc-page-sidebar" />
      </div>
    </div>
  )
}
