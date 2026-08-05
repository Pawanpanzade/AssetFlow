import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import * as searchService from '@/services/search.service'

export function SearchResultsPage() {
  const [searchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''

  const { data, isLoading } = useQuery({
    queryKey: ['global-search', q],
    queryFn: () => searchService.globalSearch(q),
    enabled: !!q,
  })

  return (
    <div>
      <PageHeader title={`Search results for "${q}"`} />

      {isLoading && <p className="text-sm text-muted-foreground">Searching…</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {(data?.assets ?? []).map((a) => (
              <div key={a._id}>
                {a.assetTag} — {a.name}
              </div>
            ))}
            {data && data.assets.length === 0 && <p className="text-muted-foreground">No matches</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Employees</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {(data?.employees ?? []).map((e) => (
              <div key={e._id}>
                {e.firstName} {e.lastName} — {e.email}
              </div>
            ))}
            {data && data.employees.length === 0 && <p className="text-muted-foreground">No matches</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Departments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {(data?.departments ?? []).map((d) => (
              <div key={d._id}>
                {d.code} — {d.name}
              </div>
            ))}
            {data && data.departments.length === 0 && <p className="text-muted-foreground">No matches</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {(data?.categories ?? []).map((c) => (
              <div key={c._id}>
                {c.code} — {c.name}
              </div>
            ))}
            {data && data.categories.length === 0 && <p className="text-muted-foreground">No matches</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
