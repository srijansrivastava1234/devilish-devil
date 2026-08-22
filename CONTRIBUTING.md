# Contributing to Devilish Devil

Thank you for your interest in contributing to Devilish Devil! Below are the guidelines for setting up your local environment and submitting changes.

## Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Run the local development server:
   ```bash
   pnpm dev
   ```

## Development Standards

* **React 19 & TypeScript**: Ensure all components are written using React 19 hooks and fully typed in TypeScript.
* **Tailwind CSS v4**: Use the new Tailwind v4 styling system. Utility configurations are defined directly in `src/index.css`.
* **Convex Database**: Ensure backend operations utilize the Convex query and mutation patterns. Keep `schemaValidation` false in the schema.
