/**
 * The build-up before a pull is shown (DESIGN.md, Pulling). Every pull starts at stage 1; each stage adds to the ones
 * before it, so how far it gets says how rare the pull is. The looks are in index.css, under `.build-up`.
 */
export function PullBuildUp({ stage }: { stage: number }) {
  return (
    <div role="img" aria-label="Pulling…" data-stage={stage} className="build-up">
      <span className="build-up-rays" />
      <span className="build-up-ring" />
      <span className="build-up-ring build-up-ring-late" />
      <span className="build-up-orb" />
    </div>
  )
}
