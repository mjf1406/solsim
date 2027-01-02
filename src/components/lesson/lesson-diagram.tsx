export function LessonDiagram({ src, title }: { src: string; title: string }) {
  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center p-3">
      <img
        src={src}
        alt={title}
        className="max-h-full max-w-full object-contain"
      />
    </div>
  )
}
