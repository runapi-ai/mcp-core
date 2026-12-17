# Changelog

## [v0.10.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.10.0) - 2026-12-17

### Added
- Add `apiServiceNamespace`, `contractService` and `findLlmModel`, the optional `llm_models` contract field, and the `LlmModelInfo` type. `findAction` and `findModelForAction` accept either the contract service slug or its API namespace.

### Changed
- `listContractModels` now includes endpoints with an empty model roster, with `model` left undefined.

### Fixed
- Task routes and price schedule lookups now convert dots as well as dashes in a service slug to underscores, so `gpt-image-2.5` routes to `/api/v1/gpt_image_2_5/...`.


## [v0.9.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.9.0) - 2026-12-08

### Added
- Submit bug reports with a stable idempotency key and receive a report reference.

### Removed
- Remove the collection source_url field from the RunApiPrompt type.
  Migration: Remove source_url references from Prompt consumers; the public Prompt API does not return collection provenance.


## [v0.8.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.8.0) - 2026-11-30

### Added
- Add the optional `media` list to `RunApiPrompt`, typing each Prompt's approved example images with role, modality, media type, URL, and alt text.
- Type recorded width and height for RunAPI-hosted prompt covers in `media` and beside `preview_url`.
- Add grouped `categories` with `use`, `style`, and `subject` slug arrays to the public `RunApiPrompt` type.
- Forward `sort`, `has_image`, and `runnable_by` query parameters in `searchPrompts` and type `request_example` on `RunApiPromptEndpoint`.

### Changed
- Require Zod 4.6.6 or newer and export that schema builder so MCP core consumers use a secure runtime. Zod 3.x has no patch for GHSA-mrhx-c7xc-m3w5. This is a breaking type change for callers that passed Zod 3 schemas.
- Send an API key for prompt search when configured, while allowing anonymous requests under the prompt quota.
- Add `template` and ordered `variables` fields to `RunApiPrompt`; `prompt` is the resolved text ready for model input.


## [v0.7.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.7.0) - 2026-10-29

### Breaking
- 【破坏性类型变更】 Require Zod >=4.6.6 and export its schema builder. Zod 3 support is deprecated and removed because Zod 3 has no patch for GHSA-mrhx-c7xc-m3w5.
  Migration: Upgrade to Zod 4.6.6 or newer, import z from @runapi.ai/mcp-core, and migrate existing Zod 3 schemas to Zod 4 before upgrading MCP core.

### Added
- Add the optional `media` list to `RunApiPrompt`, typing each Prompt's approved example images with role, modality, media type, URL, and alt text.


## [v0.6.1](https://github.com/runapi-ai/mcp-core/releases/tag/v0.6.1) - 2026-10-22

### Fixed
- Upgrade @modelcontextprotocol/sdk to ^1.32.1 to address security advisories.


## [v0.6.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.6.0) - 2026-10-15

### Breaking
- Change prompt IDs from numbers to prm_ strings and remove the featured search parameter and legacy service, action, runapi_model, and featured result fields.
  Migration: Update consumers to string IDs, remove featured arguments, and use prompt and eligible_endpoints instead of the legacy prompt metadata.

### Fixed
- Use explicit retirement metadata to exclude retired media models from discovery and creation recommendations.
  Migration: Query existing tasks with get_task. Retirement replacements are informational and do not remap model IDs.


## [v0.5.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.5.0) - 2026-09-30

### Changed
- Send tool arguments to the service without local model, enum, range, required-field, or cross-field validation. Tool descriptions still list declared types and known values.
  Migration: Invalid arguments now return the service's error, including its message, instead of a local tool-input rejection.

### Removed
- Remove `validateParams`, `validateInputRules`, `inputRulesForModel`, `zodShapeForFields`, the `InputRule` type, and the `inputRules` server option.
  Migration: Build tool schemas with `mcpZodShapeForFields` and drop the `inputRules` option; the service validates tool arguments.


## [v0.4.5](https://github.com/runapi-ai/mcp-core/releases/tag/v0.4.5) - 2026-09-28

### Fixed
- Accept declared union field types and preserve arbitrary keys in explicitly open object inputs.


## [v0.4.4](https://github.com/runapi-ai/mcp-core/releases/tag/v0.4.4) - 2026-09-16

### Added
- Let a model server route a tool's create and status calls to the action's published public path, so a capability that lives outside its model line is addressed correctly.


## [v0.4.3](https://github.com/runapi-ai/mcp-core/releases/tag/v0.4.3) - 2026-09-04

### Changed
- Add the generated hybrid lifecycle operation marker to the public MCP contract type.


## [v0.4.2](https://github.com/runapi-ai/mcp-core/releases/tag/v0.4.2) - 2026-08-21

### Fixed
- Count Unicode code points when enforcing RunAPI string-length constraints.


## [v0.4.1](https://github.com/runapi-ai/mcp-core/releases/tag/v0.4.1) - 2026-08-17

### Fixed
- Count Unicode code points when enforcing RunAPI string-length constraints.


## [v0.4.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.4.0) - 2026-08-14

### Removed
- Remove the aggregate catalog_models field from the shared MCP contract types.
  Migration: Discover aggregate models through actions[].models and resolve their fields through fields_by_model.


## [v0.3.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.3.0) - 2026-08-07

### Added
- Validate presence conditions, required-any fields, and conditional enum constraints from RunAPI contracts.


## [v0.2.3](https://github.com/runapi-ai/mcp-core/releases/tag/v0.2.3) - 2026-07-31

### Changed
- Resolve MCP prices from the RunAPI Price Schedule API instead of embedded package data.

### Fixed
- Return the documented pricing-unavailable result when a runtime pricing request does not respond.


## [v0.2.2](https://github.com/runapi-ai/mcp-core/releases/tag/v0.2.2) - 2026-07-28

### Added
- Add public Price Schedule and Price Quote clients with shared runtime lookup error handling for MCP package authors.


## [v0.2.1](https://github.com/runapi-ai/mcp-core/releases/tag/v0.2.1) - 2026-07-23

### Added
- Let RunApiClient task creation calls send an optional caller-provided Idempotency-Key header without adding it to the JSON body.


## [v0.2.0](https://github.com/runapi-ai/mcp-core/releases/tag/v0.2.0) - 2026-07-23

### Added
- Expose contract, pricing, validation, response, and task helpers without loading Local configuration or Login capabilities.


## [v0.1.8](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.8) - 2026-07-22

### Fixed
- Enforce every matching generated input rule while requiring only shared controlling fields.


## [v0.1.7](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.7) - 2026-07-20

### Changed
- Reject noncanonical task UUIDs before authenticated polling requests and encode valid task path segments.
- Publish and validate nested array and object field constraints in MCP tool schemas.
- Emit JSON Schema minItems and maxItems and enforce model-specific collection limits at runtime.


## [v0.1.6](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.6) - 2026-07-16

### Changed
- Allow generated input rules to omit required or forbidden field arrays.
- Keep MCP core validation compatible with contract-provided Kling V3 Turbo rules.

## [v0.1.5](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.5) - 2026-07-08

### Changed
- Publish MCP browser login support, shared RunAPI config handling, and refreshed session behavior.

## [v0.1.4](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.4) - 2026-06-24

### Changed
- Keep MCP core package metadata and release staging checks aligned with public README requirements.

### Fixed
- Add README documentation to the @runapi.ai/mcp-core npm package so the npm package page renders useful library documentation.

## [v0.1.3](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.3) - 2026-06-24

### Changed
- Publish the MCP core library with updated package metadata.
- Align the core User-Agent version with the package version.

## [v0.1.2](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.2) - 2026-06-23

### Changed
- Support per-model divergent-required schemas and hardened the declared enum union so per-model MCP servers advertise a safe union schema and enforce each model's own required fields at request time.

## [v0.1.1](https://github.com/runapi-ai/mcp-core/releases/tag/v0.1.1) - 2026-06-23

### Added
- Support for no-model endpoints: actions whose fields live under the `_` roster now resolve, expose their fields, and reach task creation.

### Fixed
- `fieldsForModel` falls back to the `_` roster; `findModelForAction` returns a no-model result instead of failing; the create body omits `model` when there is none; no-model prices are keyed under `_`.
