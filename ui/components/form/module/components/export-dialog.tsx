import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog"
import { SubmissionsType } from "@/types/submit-types"
import { ReactNode, useState } from "react"
import { funcNormalizeSubmissionsForCard } from "../func/func-normalize-submissions"
import { Button } from "@/components/ui/button"
import {
  funcExportToCsv,
  funcExportToExcel,
  funcExportToPdf,
} from "../func/func-export-submissions"
import { toast } from "sonner"
import { Spinner } from "@/components/ui/spinner"
import { Checkbox } from "@/components/ui/checkbox"

export function ExportDialog({
  children,
  data,
  loadAll,
  total,
}: {
  children: ReactNode
  loadAll?: () => Promise<SubmissionsType>
  total?: number
  data: {
    submissions: SubmissionsType
  }
}) {
  const [open, setOpen] = useState(false)

  const [type, setType] = useState<"CSV" | "Excel" | "PDF">("Excel")

  const [loading, setLoading] = useState(false)
  const count = total ?? data?.submissions?.submissions?.length ?? 0

  const download = async () => {
    setLoading(true)
    try {
      const all = loadAll ? await loadAll() : data.submissions
      const rows = funcNormalizeSubmissionsForCard(all)
      if (!rows.length) {
        toast.info("No submissions to export")
        return
      }
      if (type === "Excel") funcExportToExcel(rows)
      else if (type === "CSV") funcExportToCsv(rows)
      else funcExportToPdf(rows)
      setOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {loadAll ? "Export all submissions" : `Export ${count} submissions`}
          </DialogTitle>
          <DialogDescription>
            {loadAll
              ? "Download all submissions for this form as Excel, CSV, or PDF. The current search is not applied."
              : `Download ${count} submissions as Excel, CSV, or PDF.`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 p-4">
          <div className="flex cursor-pointer items-center gap-2">
            <Checkbox
              checked={type === "Excel"}
              onCheckedChange={() => setType("Excel")}
              id="export-excel"
            />
            <label
              htmlFor="export-excel"
              className="cursor-pointer text-sm font-medium select-none"
            >
              Excel (.xlsx)
            </label>
          </div>
          <div className="flex cursor-pointer items-center gap-2">
            <Checkbox
              checked={type === "CSV"}
              onCheckedChange={() => setType("CSV")}
              id="export-csv"
            />
            <label
              htmlFor="export-csv"
              className="cursor-pointer text-sm font-medium select-none"
            >
              CSV (.csv)
            </label>
          </div>
          <div className="flex cursor-pointer items-center gap-2">
            <Checkbox
              checked={type === "PDF"}
              onCheckedChange={() => setType("PDF")}
              id="export-pdf"
            />
            <label
              htmlFor="export-pdf"
              className="cursor-pointer text-sm font-medium select-none"
            >
              PDF (.pdf)
            </label>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              Close
            </Button>
          </DialogClose>
          <Button onClick={download} disabled={loading}>
            {loading && <Spinner />}{" "}
            {loading ? "Preparing download…" : `Download ${type}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
