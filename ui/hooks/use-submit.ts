import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { urls } from "@/const/urls"
import {
  SubmissionsType,
  PaginatedSubmissions,
  SubmitAnswerType,
  SubmitOverviewType,
} from "@/types/submit-types"
import { ResType } from "@/types/res-types"
import { envs } from "@/const/envs"
import { queryKeys } from "@/const/query-key"
import UseServer from "./use-server"
import { useParams } from "next/navigation"
import { toast } from "sonner"

export function useSubmitAdd() {
  return useMutation({
    mutationFn: async ({ body }: { body: SubmitAnswerType }) => {
      const res = await fetch(
        `${envs?.backendUrl}${urls.submit.addSubmit({ formId: body?.formId })}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      )
      return (await res.json()) as ResType<any>
    },
  })
}

export function useSubmitCount({ formId }: { formId: string }) {
  return useQuery({
    queryKey: queryKeys.submit.count({ formId }),
    queryFn: () =>
      UseServer({
        url: urls.submit.overview({ formId }),
        method: "GET",
      }) as Promise<
        ResType<{
          overview: SubmitOverviewType
        }>
      >,
    enabled: Boolean(formId),
  })
}

export async function fetchSubmissionsPage({
  formId,
  page,
  limit,
  search = "",
  snapshotAt,
}: {
  formId: string
  page: number
  limit: number
  search?: string
  snapshotAt?: string
}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  if (search) params.set("search", search)
  if (snapshotAt) params.set("snapshotAt", snapshotAt)
  const response = (await UseServer({
    url: `${urls.submit.all({ formId })}?${params}`,
    method: "GET",
  })) as ResType<{ submissions: PaginatedSubmissions }>
  if (!response.success || !response.data?.submissions) {
    throw new Error(
      typeof response.message === "string"
        ? response.message
        : "Unable to load submissions"
    )
  }
  return response.data.submissions
}

export async function fetchAllSubmissions(
  formId: string
): Promise<SubmissionsType> {
  const first = await fetchSubmissionsPage({ formId, page: 1, limit: 100 })
  const fields = new Map(first.formFields.map((field) => [field.id, field]))
  const submissions = [...first.submissions]
  for (let page = 2; page <= first.pagination.totalPages; page++) {
    const result = await fetchSubmissionsPage({ formId, page, limit: 100, snapshotAt: first.pagination.snapshotAt })
    for (const field of result.formFields) fields.set(field.id, field)
    submissions.push(...result.submissions)
  }
  return { formFields: [...fields.values()], submissions }
}

export function useSubmits({
  formId,
  page,
  limit,
  search,
}: {
  formId: string
  page: number
  limit: number
  search: string
}) {
  return useQuery({
    queryKey: [...queryKeys.submit.all({ formId }), { page, limit, search }],
    queryFn: () => fetchSubmissionsPage({ formId, page, limit, search }),
    enabled: Boolean(formId),
  })
}

export function useSubmitsDelete() {
  const { formId } = useParams<{ formId: string }>()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ submitIds }: { submitIds: string[] }) =>
      UseServer({
        url: urls.submit.all({ formId }),
        method: "DELETE",
        body: {
          submitIds,
        },
      }) as Promise<ResType<any>>,
    onError: (error) => {
      toast.error(error?.message)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.submit.all({ formId }),
      })
      queryClient.invalidateQueries({
        queryKey: queryKeys.submit.count({ formId }),
      })
    },
  })
}
