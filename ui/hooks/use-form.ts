import { queryKeys } from "@/const/query-key"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams } from "next/navigation"
import { useFetch } from "./use-fetch"
import { urls } from "@/const/urls"
import { ResType } from "@/types/res-types"
import { FormCreateType, FormType, FormUpdateType } from "@/types/form-types"
import { toast } from "sonner"
import { flushFieldUpdates } from "@/lib/pending-field-updates"

export function useForms() {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  return useQuery({
    queryKey: queryKeys.form.all({ workspaceId }),
    queryFn: () =>
      useFetch({
        url: urls.form.all({ workspaceId }),
        method: "GET",
      }) as Promise<ResType<{ forms: FormType[] }>>,
  })
}

export function useForm() {
  const { formId } = useParams<{ formId: string }>()
  return useQuery<ResType<{ form: FormType }>>({
    queryKey: queryKeys.form.byId({ formId }),
    queryFn: () =>
      useFetch({
        url: urls.form.byId({ formId }),
        method: "GET",
      }) as Promise<ResType<{ form: FormType }>>,
    enabled: Boolean(formId),
  })
}

export function useFormTrash() {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  return useQuery({
    queryKey: queryKeys.form.trash({ workspaceId }),
    queryFn: () =>
      useFetch({
        url: urls.form.trash({ workspaceId }),
        method: "GET",
      }) as Promise<ResType<{ forms: FormType[] }>>,
  })
}

export function useFormCreate() {
  const queryClient = useQueryClient()
  const { workspaceId } = useParams<{ workspaceId: string }>()
  return useMutation({
    mutationFn: (body: FormCreateType) =>
      useFetch({
        url: urls.form.create({ workspaceId }),
        method: "POST",
        body,
      }) as Promise<ResType<{ form: FormType }>>,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.form.all({
          workspaceId,
        }),
      })
    },
  })
}

export function useFormUpdate() {
  const queryClient = useQueryClient()
  const { workspaceId } = useParams<{ workspaceId: string }>()
  return useMutation({
    mutationFn: ({ body, id }: { body: FormUpdateType; id: string }) =>
      useFetch({
        url: urls.form.byId({ formId: id }),
        method: "PATCH",
        body,
      }) as Promise<ResType<{ form: FormType }>>,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.form.all({
          workspaceId,
        }),
      })
      queryClient.invalidateQueries({
        queryKey: queryKeys.form.byId({
          formId: variables?.id,
        }),
      })
      if (
        variables.body.status == "ARCHIVED" ||
        variables.body.status == "DRAFT"
      ) {
        queryClient.refetchQueries({
          queryKey: queryKeys.form.trash({ workspaceId }),
        })
      }
    },
    onError: (error) => {
      toast.error(error?.message)
    },
  })
}

export function useFormDelete() {
  const queryClient = useQueryClient()
  const { workspaceId } = useParams<{ workspaceId: string }>()
  return useMutation({
    mutationFn: ({ formId }: { formId: string }) =>
      useFetch({
        url: urls.form.byId({ formId }),
        method: "DELETE",
      }) as Promise<ResType<{ form: FormType }>>,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.form.trash({ workspaceId }),
      })
    },
  })
}

export function useFormPublish(target?: {
  formId: string
  workspaceId: string
}) {
  const params = useParams<{ workspaceId: string; formId: string }>()
  const { formId, workspaceId } = target ?? params
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await flushFieldUpdates(formId)
      return useFetch({
        url: urls.form.publish({ formId, workspaceId }),
        method: "POST",
      }) as Promise<ResType<{ form: FormType }>>
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.form.all({ workspaceId }),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.form.byId({ formId }),
        }),
      ])
      toast.success("Form published")
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useFormPreview({ formId }: { formId: string }) {
  return useQuery<ResType<{ form: FormType }>>({
    queryKey: queryKeys.form.preview({ formId }),
    queryFn: () =>
      useFetch({
        url: urls.form.preview({ formId }),
        method: "GET",
      }) as Promise<ResType<{ form: FormType }>>,
    enabled: Boolean(formId),
    staleTime: 10,
    refetchOnMount: true,
  })
}
