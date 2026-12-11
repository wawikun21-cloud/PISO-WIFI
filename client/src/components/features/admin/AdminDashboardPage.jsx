import { useEffect, useState } from "react"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
import { Button } from "@/components/ui/button"
import { apiRequest, resolveApiUrl } from "@/lib/api.js"
import { CouponCodeDisplay } from "./CouponCodeDisplay.jsx"

export function AdminDashboardPage() {
  const [batches, setBatches] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [form, setForm] = useState({
    batchName: "",
    quantity: 10,
    durationSeconds: 3600,
  })
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [selectedBatchId, setSelectedBatchId] = useState(null)
  const [coupons, setCoupons] = useState([])
  const [generatedCodes, setGeneratedCodes] = useState([])

  const loadBatches = async (page = pagination.page) => {
    setLoading(true)
    try {
      const data = await apiRequest(
        `/api/coupons/batches?page=${page}&limit=${pagination.limit}`
      )
      setBatches(data.batches)
      setPagination(data.pagination)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    apiRequest("/api/coupons/batches?page=1&limit=10")
      .then((data) => {
        if (active) {
          setBatches(data.batches)
          setPagination(data.pagination)
        }
      })
      .catch((error) => {
        if (active) {
          setMessage(error.message)
        }
      })
    return () => {
      active = false
    }
  }, [])

  const handleGenerate = async (event) => {
    event.preventDefault()
    if (!form.batchName.trim()) {
      setMessage("A batch name is required.")
      return
    }
    setLoading(true)
    setMessage("")
    try {
      const data = await apiRequest("/api/coupons/batches", {
        method: "POST",
        body: {
          batchName: form.batchName,
          quantity: Number(form.quantity),
          durationSeconds: Number(form.durationSeconds),
        },
      })
      setGeneratedCodes(data.coupons)
      setMessage(
        `Generated ${data.coupons.length} coupons. Click "Show Codes" to view and copy them.`
      )
      setForm((current) => ({ ...current, batchName: "" }))
      await loadBatches(1)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const exportBatch = (batchId) => {
    window.location.assign(
      resolveApiUrl(`/api/coupons/batches/${batchId}/export`)
    )
  }

  const loadCoupons = async (batchId) => {
    setSelectedBatchId(batchId)
    try {
      const data = await apiRequest(
        `/api/coupons/batches/${batchId}/coupons?page=1&limit=20`
      )
      setCoupons(data.coupons)
    } catch (error) {
      setMessage(error.message)
    }
  }

  const revokeCoupon = async (couponId) => {
    if (!window.confirm("Revoke this unused coupon?")) {
      return
    }
    try {
      await apiRequest(`/api/coupons/${couponId}/revoke`, {
        method: "PATCH",
      })
      setCoupons((current) =>
        current.map((coupon) =>
          coupon.id === couponId ? { ...coupon, status: "revoked" } : coupon
        )
      )
      setMessage("Coupon revoked.")
      await loadBatches(pagination.page)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <AppLayout title="Admin Dashboard">
      <form
        className="grid gap-4 rounded-lg border border-border p-5 md:grid-cols-4"
        onSubmit={handleGenerate}
      >
        <label className="text-sm font-medium">
          Batch name
          <input
            value={form.batchName}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                batchName: event.target.value,
              }))
            }
            className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
        <label className="text-sm font-medium">
          Quantity
          <input
            type="number"
            min="1"
            max="500"
            value={form.quantity}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                quantity: event.target.value,
              }))
            }
            className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
        <label className="text-sm font-medium">
          Duration (seconds)
          <input
            type="number"
            min="60"
            max="2592000"
            value={form.durationSeconds}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                durationSeconds: event.target.value,
              }))
            }
            className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
        <Button className="self-end" type="submit" disabled={loading}>
          Generate
        </Button>
      </form>

      {message ? (
        <p className="mt-4 text-sm" role="status">
          {message}
        </p>
      ) : null}

      {generatedCodes.length > 0 && (
        <CouponCodeDisplay
          codes={generatedCodes}
          onClear={() => setGeneratedCodes([])}
        />
      )}

      <section className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left">
          <thead className="border-b border-border text-sm">
            <tr>
              <th className="p-3">Batch name</th>
              <th className="p-3">Quantity</th>
              <th className="p-3">Unused</th>
              <th className="p-3">Redeemed</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((batch) => (
              <tr key={batch.id} className="border-b border-border">
                <td className="p-3">{batch.batchName}</td>
                <td className="p-3">{batch.quantity}</td>
                <td className="p-3">{batch.statusCounts.unused}</td>
                <td className="p-3">{batch.statusCounts.redeemed}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => exportBatch(batch.id)}
                    >
                      Export
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => loadCoupons(batch.id)}
                    >
                      Coupons
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {selectedBatchId ? (
        <section className="mt-6 overflow-x-auto rounded-lg border border-border">
          <h2 className="border-b border-border p-3 font-semibold">
            Batch {selectedBatchId} coupons
          </h2>
          <table className="w-full text-left">
            <thead className="border-b border-border text-sm">
              <tr>
                <th className="p-3">Coupon ID</th>
                <th className="p-3">Status</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.id} className="border-b border-border">
                  <td className="p-3">{coupon.id}</td>
                  <td className="p-3">{coupon.status}</td>
                  <td className="p-3">{coupon.durationSeconds}s</td>
                  <td className="p-3">
                    {coupon.status === "unused" ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        type="button"
                        onClick={() => revokeCoupon(coupon.id)}
                      >
                        Revoke
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </AppLayout>
  )
}
