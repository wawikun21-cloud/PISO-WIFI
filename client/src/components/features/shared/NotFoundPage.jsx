import { Link } from "react-router-dom"

export function NotFoundPage() {
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <section className="text-center">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <Link className="mt-4 inline-block underline" to="/">
          Return home
        </Link>
      </section>
    </main>
  )
}
