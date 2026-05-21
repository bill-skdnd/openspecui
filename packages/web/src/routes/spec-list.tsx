import { useUiMessages } from '@/lib/i18n/ui-locale-context'
import { useFormatRelativeTime } from '@/lib/i18n/use-format-time'
import { useSpecsSubscription } from '@/lib/use-subscription'
import { VTLink } from '@/lib/view-transitions/navigation'
import { getSharedElementBinding } from '@/lib/view-transitions/shared-elements'
import { ChevronRight, FileText } from 'lucide-react'

export function SpecList() {
  const messages = useUiMessages()
  const formatRelativeTime = useFormatRelativeTime()
  const { data: specs, isLoading } = useSpecsSubscription()

  if (isLoading && !specs) {
    return <div className="route-loading animate-pulse">{messages.specs.loading}</div>
  }

  return (
    <div className="space-y-6 p-4">
      <h1 className="font-nav flex items-center gap-2 text-2xl font-bold">
        <FileText className="h-6 w-6 shrink-0" />
        {messages.specs.title}
      </h1>

      <div className="border-border divide-border divide-y rounded-lg border">
        {specs?.map((spec) => {
          const sharedDescriptor = { family: 'specs', entityId: spec.id } as const

          return (
            <VTLink
              key={spec.id}
              to="/specs/$specId"
              params={{ specId: spec.id }}
              state={(prev) => ({
                ...prev,
                __vtHandoff: {
                  family: 'specs',
                  entityId: spec.id,
                  title: spec.name,
                  subtitle: spec.id,
                },
              })}
              vt={{ sharedElements: sharedDescriptor }}
              {...getSharedElementBinding(sharedDescriptor, 'container')}
              className="hover:bg-muted/50 flex items-center justify-between p-4"
            >
              <div className="flex items-center gap-3">
                <FileText
                  {...getSharedElementBinding(sharedDescriptor, 'icon')}
                  className="text-muted-foreground h-5 w-5"
                />
                <div>
                  <div
                    {...getSharedElementBinding(sharedDescriptor, 'title')}
                    className="font-medium"
                  >
                    {spec.name}
                  </div>
                  <div className="text-muted-foreground text-sm">
                    {spec.id}
                    {spec.updatedAt > 0 && <> · {formatRelativeTime(spec.updatedAt)}</>}
                  </div>
                </div>
              </div>
              <ChevronRight className="text-muted-foreground h-4 w-4" />
            </VTLink>
          )
        })}
        {specs?.length === 0 && (
          <div className="text-muted-foreground p-4 text-center">{messages.specs.empty}</div>
        )}
      </div>
    </div>
  )
}
