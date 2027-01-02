import { citationById, type CitationId } from "@/lib/citations/registry"

export function KeywordPopoverBody({
  definition,
  diagram,
  sourceId,
}: {
  definition: string
  diagram?: string
  sourceId?: CitationId
}) {
  const source = sourceId ? citationById(sourceId) : null
  return (
    <div className="flex max-w-xs flex-col gap-2">
      {diagram ? (
        <div
          aria-hidden
          className="w-full text-current [&_svg]:h-auto [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: diagram }}
        />
      ) : null}
      <p className="text-sm leading-snug">{definition}</p>
      {source ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-link underline underline-offset-2"
        >
          Source: {source.publisher}
          <span className="sr-only"> (opens in new tab)</span>
        </a>
      ) : null}
    </div>
  )
}
