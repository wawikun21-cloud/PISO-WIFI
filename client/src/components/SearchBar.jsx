import { Button } from "@/components/ui/button"

export function SearchBar() {
  return (
    <form className="flex gap-2">
      <input
        id="search-input"
        type="text"
        placeholder="Search..."
        aria-label="Search"
      />
      <Button
        variant="ghost"
        size="sm"
        aria-label="Search"
        onClick={() => null}
      >
        Search
      </Button>
    </form>
  )
}

export default SearchBar;