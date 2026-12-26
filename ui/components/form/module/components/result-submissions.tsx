"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import {
  Download,
  Grid2x2,
  RotateCw,
  Search,
  TableCellsMerge,
} from "lucide-react"
import { PageSpinner } from "@/components/shared/loader-r"
import { fetchAllSubmissions, useSubmits } from "@/hooks/use-submit"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ButtonGroup } from "@/components/ui/button-group"
import { SubmissionTable } from "./submission-table"
import { SubmissionsCards } from "./submission-cards"
import { ExportDialog } from "./export-dialog"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
} from "@/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function ResultSubmissions() {
  const { formId } = useParams<{ formId: string }>()
  const [view, setView] = useState<"table" | "card">("table")
  const [input, setInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [input])

  const { data, isLoading, refetch, isFetching, error } = useSubmits({
    formId,
    page,
    limit,
    search,
  })
  const totalPages = data?.pagination.totalPages ?? 0
  useEffect(() => {
    if (data && page > Math.max(1, totalPages)) setPage(Math.max(1, totalPages))
  }, [data, page, totalPages])

  const pages = Array.from(new Set([1, page - 1, page, page + 1, totalPages]))
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b)

  return (
    <div className="flex w-full flex-col gap-4 p-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button
            onClick={() => refetch()}
            disabled={isFetching}
            variant="outline"
            size="icon-sm"
            aria-label="Refresh submissions"
          >
            <RotateCw className={cn(isFetching && "animate-spin")} />
          </Button>
          <InputGroup className="w-fit">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search submissions…"
              value={input}
              maxLength={200}
              onChange={(e) => setInput(e.target.value)}
            />
          </InputGroup>
        </div>
        <div className="flex items-center gap-2">
          <ExportDialog
            data={{ submissions: data ?? { formFields: [], submissions: [] } }}
            loadAll={() => fetchAllSubmissions(formId)}
          >
            <Button variant="outline" size="sm">
              <Download /> Export all
            </Button>
          </ExportDialog>
          <ButtonGroup>
            <Button
              size="sm"
              variant="outline"
              aria-label="Table view"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
              className={cn(view === "table" && "bg-accent")}
            >
              <TableCellsMerge />
            </Button>
            <Button
              size="sm"
              variant="outline"
              aria-label="Card view"
              aria-pressed={view === "card"}
              onClick={() => setView("card")}
              className={cn(view === "card" && "bg-accent")}
            >
              <Grid2x2 />
            </Button>
          </ButtonGroup>
        </div>
      </div>
      {isLoading ? (
        <PageSpinner />
      ) : error ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : data ? (
        <>
          {view === "table" ? (
            <SubmissionTable
              key={`${page}-${limit}-${search}`}
              data={{ submissions: data }}
              globalFilter=""
            />
          ) : (
            <SubmissionsCards data={{ submissions: data }} globalFilter="" />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              {data.pagination.total
                ? `${(page - 1) * limit + 1}–${Math.min(page * limit, data.pagination.total)}`
                : "0"}{" "}
              of {data.pagination.total} submissions
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Rows per page
              </span>
              <Select
                value={String(limit)}
                onValueChange={(value) => {
                  setLimit(Number(value))
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-20" aria-label="Rows per page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 20, 50, 100].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  />
                </PaginationItem>
                {pages.map((n, index) => (
                  <PaginationItem key={n} className="flex items-center">
                    {index > 0 && n - pages[index - 1] > 1 && (
                      <PaginationEllipsis />
                    )}
                    <PaginationLink
                      isActive={n === page}
                      onClick={() => setPage(n)}
                    >
                      {n}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      ) : null}
    </div>
  )
}
