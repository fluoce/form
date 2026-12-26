import * as XLSX from "xlsx"
import jsPDF from "jspdf"

type ExportSubmission = {
  id: string
  status: string
  device: string | null
  createdAt: Date | string
  completedAt: Date | string | null
  answeredCount: number
  questions: { fieldId: string; question: string; answer: unknown }[]
}

function exportRows(submissions: ExportSubmission[]) {
  const labels = new Map<string, string>()
  const used = new Set([
    "ID",
    "Status",
    "Device",
    "CreatedAt",
    "CompletedAt",
    "AnsweredCount",
  ])
  for (const submission of submissions) {
    for (const question of submission.questions) {
      if (labels.has(question.fieldId)) continue
      const base = question.question || "Question"
      let label = base
      let index = 2
      while (used.has(label)) label = `${base} (${index++})`
      used.add(label)
      labels.set(question.fieldId, label)
    }
  }
  return submissions.map((submission) => {
    const row: Record<string, unknown> = {
      ID: submission.id,
      Status: submission.status,
      Device: submission.device ?? "",
      CreatedAt: String(submission.createdAt),
      CompletedAt: submission.completedAt ? String(submission.completedAt) : "",
      AnsweredCount: submission.answeredCount,
    }
    for (const question of submission.questions) {
      const label = labels.get(question.fieldId)!
      const value = question.answer
      row[label] =
        value !== null && typeof value === "object"
          ? JSON.stringify(value)
          : (value ?? "")
    }
    return row
  })
}

export function funcExportToExcel(submissions: ExportSubmission[]) {
  const worksheet = XLSX.utils.json_to_sheet(exportRows(submissions))
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Submissions")
  XLSX.writeFile(workbook, "submissions.xlsx")
}

export function funcExportToCsv(submissions: ExportSubmission[]) {
  const worksheet = XLSX.utils.json_to_sheet(exportRows(submissions))
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Submissions")
  XLSX.writeFile(workbook, "submissions.csv")
}

export function funcExportToPdf(submissions: ExportSubmission[]) {
  const doc = new jsPDF()
  let y = 20
  const write = (text: string, size: number, indent = 14) => {
    doc.setFontSize(size)
    const lines: string[] = doc.splitTextToSize(text, 196 - indent)
    for (const line of lines) {
      if (y > 275) {
        doc.addPage()
        y = 20
      }
      doc.text(line, indent, y)
      y += size * 0.45 + 2
    }
  }
  submissions.forEach((submission, index) => {
    if (index) doc.addPage()
    y = 20
    write(`Form Response ${index + 1}`, 18)
    y += 5
    write(`Submission ID: ${submission.id}`, 11)
    write(`Status: ${submission.status}`, 11)
    write(`Device: ${submission.device ?? "—"}`, 11)
    write(`Created: ${submission.createdAt}`, 11)
    write(`Completed: ${submission.completedAt ?? "—"}`, 11)
    y += 5
    submission.questions.forEach((question, questionIndex) => {
      write(`Q${questionIndex + 1}. ${question.question}`, 13)
      const answer =
        typeof question.answer === "object"
          ? JSON.stringify(question.answer)
          : String(question.answer ?? "")
      write(answer, 11, 20)
      y += 5
    })
  })
  doc.save("submissions.pdf")
}
