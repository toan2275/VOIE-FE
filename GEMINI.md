# VOIE Frontend Memory

## Mission
- Build and maintain the Angular 15 VOIE (Vietnamese Order Information Extraction) frontend in `src/app`, following the architecture and design conventions of `WH-FE` and integrating seamlessly with `VOIE-BE`.

## Project Rules
- Follow `AGENTS.md` as the primary engineering contract.
- Keep code TypeScript strict and consistent with `.editorconfig` (2 spaces, final newline, trimmed trailing spaces).
- Keep API endpoints centralized in `src/environments/BaseURL.ts`. Do not hardcode backend URLs.
- Reuse current auth flow, guards (`AuthGuard`, `GuestGuard`), directive (`HasAnyPermissionDirective`), and interceptors (`JwtInterceptor`, `ErrorInterceptor`).
- Keep DTO payloads aligned with `VOIE-BE` snake_case contracts (`BaseResponse<T>`, `PageResponse<T>`).
