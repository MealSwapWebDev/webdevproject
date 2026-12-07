## Class requirements (always follow)

- Create a new branch for each user story (e.g. feature/story-3-...).
- Never commit directly to main.
- Ask me before merging any branch into main.

- Keep the existing component architecture: one folder per feature under
  src/Components/, PascalCase .jsx files, function components with hooks,
  export default. Break large components into smaller reusable ones.
  Exception: src/Components/ui/ holds shadcn/ui-generated files, which keep
  shadcn's lowercase names (button.jsx, card.jsx...) so `npx shadcn add` works.
- All Parse/database access stays in src/Services/*Service.js, never in
  components.
- Routes stay defined in Components.jsx.
- Plain JavaScript/JSX only, no TypeScript.
- Keep accessibility: labels with htmlFor, aria-labels on icon buttons,
  errors in <p role="alert">.
- Styling changes must not change data logic or behavior.
