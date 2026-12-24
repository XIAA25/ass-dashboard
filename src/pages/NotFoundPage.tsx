import { Page } from '../components/ui'

export function NotFoundPage() {
  return <Page title="Page not found" back={{ to: '/', label: 'Back to the board' }} />
}
