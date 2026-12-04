# React + JavaScript + JSX + Vite + shadcn/ui

This is a template for a new Vite project with React, JavaScript, and shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `src/components` directory.

## Using components

To use the components in your app, import them as follows:

```jsx
import { Button } from "@/components/ui/button"
```

## Stateful behavior & effects

Custom hooks manage external sync subscriptions and clean up listeners on unmount.
Examples:

- `useExternalSync(url)` — starts a periodic fetch, returns `{ lastUpdate, subscription }`.

## Features

The app uses a feature-based layout via the `features/` folder when ready; start by adding feature modules under `src/components/...`.
