# Repository Guidelines

## Project Structure & Module Organization
- `src/app/pages`: feature screens (`dashboard`, `workbench`, `compare`, `llm-assistant`, `orders`, `catalog`, `benchmarks`, `account/*`, `not-found`).
- `src/app/authenticate`: public landing, login, and register views.
- `src/app/service`: API services grouped by domain (`AuthService`, `CatalogService`, `ExtractionService`, `DraftOrderService`, `LlmService`, `ReferenceDataService`, `HealthService`, `SystemService`).
- `src/app/dto/request` and `src/app/dto/response`: typed payload contracts matching VOIE-BE snake_case JSON schemas.
- `src/app/share`: reusable layout/UI (`header`, `sidebar`, `footer`, `toastr`).
- `src/app/security`: route guards, permission directive, and HTTP interceptors (`JwtInterceptor`, `ErrorInterceptor`).
- `src/app/helper`: enums, constraints, and mappers (`AuthMapper`).
- `src/assets`: runtime env config (`env.js`, `env.template.js`) and static assets; global styles are in `src/styles*.css`.

## Build, Test, and Development Commands
- `npm install`: install dependencies.
- `npm start`: run local dev server (`ng serve --port 4200`) connecting to VOIE-BE on `http://localhost:8080/api/v1/`.
- `npm run build`: create production bundle in `dist/voie-fe`.
- `npm run watch`: rebuild continuously in development mode.
- `npm test`: run unit tests with Jasmine + Karma.

## Coding Style & Naming Conventions
- Follow `.editorconfig`: UTF-8, 2-space indentation, final newline, trimmed trailing spaces.
- Keep code TypeScript-strict (`tsconfig.json` has strict checks enabled).
- Use kebab-case for Angular file names (example: `draft-order.service.ts`).
- Use PascalCase for classes/interfaces and DTO file names (example: `CreateDraftOrderRequest.ts`).
- Use single quotes in `.ts` files.

## Security & Configuration Tips
- Keep API endpoints centralized in `src/environments/BaseURL.ts`; avoid hardcoded URLs.
- Never commit secrets or tokens.
- Re-test auth flow after routing/security changes to confirm guards and interceptors still enforce access.
