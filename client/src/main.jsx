import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App.jsx"
import { ThemeProvider } from "@/components/theme-provider.jsx"
import { ErrorBoundary } from "@/components/features/shared/ErrorBoundary.jsx"
import { SessionBootstrap } from "@/components/features/auth/SessionBootstrap.jsx"
import { TooltipProvider } from "@/components/ui/tooltip"

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <TooltipProvider>
          <SessionBootstrap>
            <App />
          </SessionBootstrap>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
)
