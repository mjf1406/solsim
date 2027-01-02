export function KeywordPopoverBody({
  definition,
  diagram,
}: {
  definition: string
  diagram?: string
}) {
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
    </div>
  )
}
