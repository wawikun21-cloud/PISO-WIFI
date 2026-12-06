import { create } from "zustand"

export const useAppStore = create((set) => ({
  user: null,
  couponBatch: [],
  session: null,
  auditLog: [],
  error: null,
  sessionInitialized: false,
  setUser: (user) => set({ user }),
  setSessionInitialized: (sessionInitialized) => set({ sessionInitialized }),
  setCouponBatch: (couponBatch) => set({ couponBatch }),
  setSession: (session) => set({ session }),
  addAuditEntry: (entry) =>
    set((state) => ({ auditLog: [entry, ...state.auditLog].slice(0, 100) })),
  setError: (error) => set({ error }),
}))
