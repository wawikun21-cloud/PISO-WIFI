import { useCallback, useEffect, useState } from "react"
import { apiRequest, resolveApiUrl } from "@/lib/api.js"

const BATCH_PAGE_SIZE = 6
const COUPON_PAGE_SIZE = 12
const EMPTY_PAGINATION = { page: 1, limit: 10, total: 0, totalPages: 1 }

// All data loading and changes for the admin coupon dashboard. The page only
// draws what this hook returns.
const requestBatches = (page) =>
  apiRequest(`/api/coupons/batches?page=${page}&limit=${BATCH_PAGE_SIZE}`)

export function useCouponAdmin() {
  const [batches, setBatches] = useState([])
  const [batchPagination, setBatchPagination] = useState(EMPTY_PAGINATION)
  const [batchesLoading, setBatchesLoading] = useState(true)
  const [selectedBatchId, setSelectedBatchId] = useState(null)
  const [coupons, setCoupons] = useState([])
  const [couponPagination, setCouponPagination] = useState(EMPTY_PAGINATION)
  const [couponsLoading, setCouponsLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState("")
  const [message, setMessage] = useState(null)

  const notify = useCallback((text, type = "success") => {
    setMessage({ text, type })
  }, [])
  const fail = useCallback((error) => notify(error.message, "error"), [notify])

  const fetchBatches = useCallback(async (page) => {
    const data = await requestBatches(page)
    setBatches(data.batches)
    setBatchPagination(data.pagination)
    return data
  }, [])

  const fetchCoupons = useCallback(async (batchId, page, status) => {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(COUPON_PAGE_SIZE),
    })
    if (status) query.set("status", status)
    const data = await apiRequest(
      `/api/coupons/batches/${batchId}/coupons?${query}`
    )
    setCoupons(data.coupons)
    setCouponPagination(data.pagination)
    return data
  }, [])

  const loadBatches = useCallback(
    async (page = 1) => {
      setBatchesLoading(true)
      try {
        await fetchBatches(page)
      } catch (error) {
        fail(error)
      } finally {
        setBatchesLoading(false)
      }
    },
    [fetchBatches, fail]
  )

  const loadCoupons = useCallback(
    async (batchId, page = 1, status = "") => {
      setCouponsLoading(true)
      try {
        await fetchCoupons(batchId, page, status)
      } catch (error) {
        fail(error)
      } finally {
        setCouponsLoading(false)
      }
    },
    [fetchCoupons, fail]
  )

  useEffect(() => {
    let active = true
    requestBatches(1)
      .then((data) => {
        if (!active) return
        setBatches(data.batches)
        setBatchPagination(data.pagination)
      })
      .catch((error) => {
        if (active) fail(error)
      })
      .finally(() => {
        if (active) setBatchesLoading(false)
      })
    return () => {
      active = false
    }
  }, [fail])

  const selectBatch = useCallback(
    (batchId) => {
      setSelectedBatchId(batchId)
      setStatusFilter("")
      setCoupons([])
      return loadCoupons(batchId, 1, "")
    },
    [loadCoupons]
  )

  const closeBatch = useCallback(() => {
    setSelectedBatchId(null)
    setCoupons([])
    setStatusFilter("")
  }, [])

  const changeStatusFilter = (status) => {
    setStatusFilter(status)
    return loadCoupons(selectedBatchId, 1, status)
  }

  const goToCouponPage = (page) =>
    loadCoupons(selectedBatchId, page, statusFilter)

  // Counts, thumbnails and the open coupon list all depend on each other, so
  // every change reloads them together.
  const refresh = useCallback(async () => {
    const tasks = [fetchBatches(batchPagination.page)]
    if (selectedBatchId) {
      tasks.push(
        fetchCoupons(selectedBatchId, couponPagination.page, statusFilter)
      )
    }
    await Promise.all(tasks)
  }, [
    fetchBatches,
    fetchCoupons,
    batchPagination.page,
    selectedBatchId,
    couponPagination.page,
    statusFilter,
  ])

  const generateBatch = async ({ batchName, quantity, durationSeconds }) => {
    const data = await apiRequest("/api/coupons/batches", {
      method: "POST",
      body: { batchName, quantity, durationSeconds },
    })
    await fetchBatches(1)
    await selectBatch(data.batch.id)
    notify(`Generated ${data.coupons.length} coupons in "${batchName}".`)
  }

  const updateCoupon = async (couponId, changes) => {
    await apiRequest(`/api/coupons/${couponId}`, {
      method: "PATCH",
      body: changes,
    })
    await refresh()
    notify("Coupon updated.")
  }

  const revokeCoupon = async (couponId) => {
    await apiRequest(`/api/coupons/${couponId}/revoke`, { method: "PATCH" })
    await refresh()
    notify("Coupon revoked.")
  }

  const deleteCoupon = async (couponId) => {
    await apiRequest(`/api/coupons/${couponId}`, { method: "DELETE" })
    // Deleting the last card of a page would leave that page empty.
    const lastOnPage = coupons.length === 1 && couponPagination.page > 1
    if (lastOnPage) {
      await fetchBatches(batchPagination.page)
      await fetchCoupons(
        selectedBatchId,
        couponPagination.page - 1,
        statusFilter
      )
    } else {
      await refresh()
    }
    notify("Coupon deleted.")
  }

  const updateBatch = async (batchId, changes) => {
    await apiRequest(`/api/coupons/batches/${batchId}`, {
      method: "PATCH",
      body: changes,
    })
    await refresh()
    notify("Batch updated.")
  }

  const deleteBatch = async (batchId) => {
    await apiRequest(`/api/coupons/batches/${batchId}`, { method: "DELETE" })
    const lastOnPage = batches.length === 1 && batchPagination.page > 1
    await fetchBatches(
      lastOnPage ? batchPagination.page - 1 : batchPagination.page
    )
    if (batchId === selectedBatchId) {
      setSelectedBatchId(null)
      setCoupons([])
    }
    notify("Batch deleted.")
  }

  const exportBatch = (batchId) => {
    window.location.assign(
      resolveApiUrl(`/api/coupons/batches/${batchId}/export`)
    )
  }

  return {
    batches,
    batchPagination,
    batchesLoading,
    selectedBatchId,
    coupons,
    couponPagination,
    couponsLoading,
    statusFilter,
    message,
    notify,
    fail,
    loadBatches,
    selectBatch,
    closeBatch,
    changeStatusFilter,
    goToCouponPage,
    generateBatch,
    updateCoupon,
    revokeCoupon,
    deleteCoupon,
    updateBatch,
    deleteBatch,
    exportBatch,
  }
}
