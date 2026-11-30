import type { ComponentProps } from "react"
import { cn } from "cn"

/** A text field of several lines, in the look of the other fields of the application. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 block min-h-24 w-full resize-y rounded-md border px-3 py-2.5 text-[15px] leading-relaxed outline-none focus-visible:ring-[3px]",
        className,
      )}
      {...props}
    />
  )
}
