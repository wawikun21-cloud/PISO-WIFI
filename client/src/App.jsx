import { Button } from "@/components/ui/button"
import { StatusPanel } from "@/components/StatusPanel.jsx"
import { SearchBar } from "@/components/SearchBar.jsx"

export default function App() {
  return (
    <div className="flex min-h-svh space-y-4 p-6">
      <h1 className="font-medium">Project ready!</h1>
      <p>You may now add components and start building.</p>
      <p>We&apos;ve already added the button component for you.</p>

      <SearchBar />
      <StatusPanel />
      <Button
        variant="ghost"
        size="sm"
        aria-label="Search"
        onClick={() => null}
      >
        Search
      </Button>
      <Button
        variant="default"
        size="default"
        aria-label="Toggle dark mode"
        onClick={() => null}
      >
        Toggle Dark Mode
      </Button>
    </div>
  )
}
