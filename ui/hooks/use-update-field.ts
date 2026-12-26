import { useDispatch } from "react-redux"
import { useFieldUpdate } from "@/hooks/use-field"
import { updatePageField } from "@/provider/store/slice/page-fields-slice"
import { FormFieldUpdateType } from "@/types/form-types"
import { useParams } from "next/navigation"
import { scheduleFieldUpdate } from "@/lib/pending-field-updates"

export function useUpdateField() {
  const dispatch = useDispatch()
  const { formId } = useParams<{ formId: string }>()
  const { mutateAsync } = useFieldUpdate()

  const updateField = (fieldId: string, data: FormFieldUpdateType) => {
    dispatch(updatePageField({ fieldId, data }))
    scheduleFieldUpdate(formId, fieldId, () =>
      mutateAsync({ fieldId, body: data })
    )
  }

  return { updateField }
}
