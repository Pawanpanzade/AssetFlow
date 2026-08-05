import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fetchHealth } from '@/services/health.service'

export function SystemStatusPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: 1,
  })

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>AssetFlow ERP — System Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading && <p className="text-sm text-muted-foreground">Checking backend…</p>}

          {isError && (
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="size-4" />
              <span className="text-sm">Cannot reach backend API</span>
            </div>
          )}

          {data && (
            <>
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="size-4 text-green-600" />
                <span>{data.message}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Database:</span>
                <Badge variant={data.data.database === 'connected' ? 'default' : 'destructive'}>
                  {data.data.database}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Uptime: {Math.round(data.data.uptimeSeconds)}s
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
