import { useMe } from '../api/auth'
import { Card } from '../components/ui'

/** The front door. The queues arrive here in the next step. */
export function HomePage() {
  const me = useMe()
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Welcome, {me.data?.username}</h1>
      <Card>
        <p className="text-zinc-700">The queues will appear here soon.</p>
      </Card>
    </div>
  )
}
