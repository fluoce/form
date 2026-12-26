import * as React from "react"
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react"
import { Button } from "./button"
import { cn } from "@/lib/utils"

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn("flex flex-row items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem(props: React.ComponentProps<"li">) {
  return <li {...props} />
}

function PaginationLink({
  className,
  isActive,
  ...props
}: React.ComponentProps<"button"> & { isActive?: boolean }) {
  return (
    <Button
      type="button"
      variant={isActive ? "outline" : "ghost"}
      size="icon"
      aria-current={isActive ? "page" : undefined}
      className={className}
      {...props}
    />
  )
}

function PaginationPrevious(props: React.ComponentProps<"button">) {
  return (
    <PaginationLink aria-label="Go to previous page" {...props}>
      <ChevronLeft />
    </PaginationLink>
  )
}

function PaginationNext(props: React.ComponentProps<"button">) {
  return (
    <PaginationLink aria-label="Go to next page" {...props}>
      <ChevronRight />
    </PaginationLink>
  )
}

function PaginationEllipsis() {
  return (
    <span
      aria-hidden="true"
      className="flex size-8 items-center justify-center"
    >
      <MoreHorizontal className="size-4" />
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
}
