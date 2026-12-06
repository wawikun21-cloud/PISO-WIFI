import { useState } from "react"
import { z } from "zod"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
import { FormField } from "@/components/features/shared/FormField.jsx"
import { Button } from "@/components/ui/button"
import { apiRequest } from "@/lib/api.js"
import { useAppStore } from "@/store/appStore.js"
import { useNavigate } from "react-router-dom"

const loginSchema = z.object({
  username: z.string().trim().min(1).max(50),
  password: z.string().min(1).max(200),
})

export function LoginPage() {
  const [values, setValues] = useState({ username: "", password: "" })
  const [errors, setErrors] = useState({})
  const setUser = useAppStore((state) => state.setUser)
  const navigate = useNavigate()

  const handleChange = (event) => {
    setValues((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const submitLogin = async (event) => {
    event.preventDefault()
    const result = loginSchema.safeParse(values)
    if (!result.success) {
      const fieldErrors = {}
      for (const issue of result.error.issues) {
        fieldErrors[issue.path[0]] = issue.message
      }
      setErrors(fieldErrors)
      return
    }
    setErrors({})
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: result.data,
      })
      setUser(data.admin)
      navigate("/admin", { replace: true })
    } catch (requestError) {
      setErrors({ password: requestError.message })
    }
  }

  return (
    <AppLayout title="Admin Login">
      <form className="mx-auto max-w-md space-y-5" onSubmit={submitLogin}>
        <FormField id="username" label="Username" error={errors.username}>
          <input
            id="username"
            name="username"
            type="text"
            value={values.username}
            onChange={handleChange}
            className="h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </FormField>
        <FormField id="password" label="Password" error={errors.password}>
          <input
            id="password"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            className="h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </FormField>
        <Button type="submit" className="w-full">
          Sign In
        </Button>
      </form>
    </AppLayout>
  )
}
