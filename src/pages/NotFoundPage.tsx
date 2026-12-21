import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-start gap-3 py-8">
      <h1 className="text-[28px] font-bold">Page not found</h1>
      <Link to="/" className="font-semibold text-secondary-ink hover:underline">
        Back to the board
      </Link>
    </div>
  )
}
