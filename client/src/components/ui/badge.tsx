import * as React from "react"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

interface BadgeProps extends React.ComponentProps<"span"> {
  asChild?: boolean
  variant?: "default" | "secondary" | "outline"
}

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot.Root : "span"

  const variants = {
    default: "bg-blue-600/90 text-white border border-blue-400/30",
    secondary: "bg-indigo-600/90 text-white border border-indigo-400/30",
    outline: "border border-slate-700 text-slate-300 bg-transparent",
  }

  return (
    <Comp
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase transition-colors",
        variants[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge }