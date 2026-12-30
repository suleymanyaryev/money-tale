# Receipt scanning: research on endpoints, effort, images and CSP

Done on 2026-12-29 for `.scratch/receipt-scanning/spec.md`. This file reports facts and decides nothing.

How to read the sources:

- **docs**: read in the provider's own docs or published API spec on 2026-12-29. The URL is beside the claim.
- **source**: read in the provider's own source code on 2026-12-29.
- **curl**: seen with curl on 2026-12-29. Every call was sent without a key, with `Origin: https://example.com`. A curl preflight shows what the server answers. It does not prove that a real browser call with a valid key works. No call was made from a real browser.
- **repo**: read in this repo.

## Summary: what changes or confirms the notes in `spec.md`

Confirmed:

- Anthropic, OpenAI (Chat Completions and Responses), OpenRouter, Gemini's OpenAI-compatible endpoint, Groq, Mistral, Together and DeepSeek all answer a CORS preflight for a `POST` with `authorization` and `content-type`, and all have a list of models (curl).
- Anthropic needs the opt-in header `anthropic-dangerous-direct-browser-access: true` (docs and curl).
- The list of models of OpenAI itself says nothing about images or effort (docs).
- The hosted app and the desktop app have no content security policy today, so a `fetch` to a typed base URL is not blocked by one (repo).

Changes or adds to the notes:

1. **"The Test button can say that the endpoint did not answer, not why" is too strong.** Most endpoints send CORS headers on a `401` too, so the page can read the status and tell a wrong key from no answer (curl). Anthropic does so only when the opt-in header is sent.
2. **"`GET /v1/models` in both styles" does not hold as a fixed path.** The path depends on the base URL: Gemini's list is at `/v1beta/openai/models`, Groq's at `/openai/v1/models`, OpenRouter's at `/api/v1/models`.
3. **"The list of models of an OpenAI-style endpoint says nothing about images or effort" is false for two providers.** OpenRouter's list holds `architecture.input_modalities`, `supported_parameters` and `reasoning.supported_efforts`. Mistral's list holds `capabilities.vision`, `reasoning_efforts` and `max_images`.
4. **"A fixed list (low, medium, high)" is narrower than the real values.** OpenAI's schema has `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`, and each model takes a subset. Anthropic has `low`, `medium`, `high`, `xhigh`, `max`.
5. **Anthropic's list of models is paged, 20 per page by default** (`limit` up to 1000). Its `capabilities` field may be `null`.
6. **Anthropic has a new API version, `2026-10-21`.** In it, `temperature`, `top_p` and `top_k` are removed, and sending one returns a 400.
7. **Some Anthropic organizations cannot call from a browser at all** (Legacy zero data retention, HIPAA readiness). The answer is a 401, even with a valid key.
8. **The Anthropic style does not work the same from a browser on other providers.** OpenRouter's preflight does not allow the header `anthropic-version`. Ollama's does not allow `x-api-key` or `anthropic-version`. Anthropic itself refuses the preflight without `anthropic-dangerous-direct-browser-access`.
9. **xAI answers the preflight with `access-control-allow-headers: *`.** By the Fetch spec, `*` does not cover `Authorization`, so a browser call with a Bearer key should fail there.
10. **Chrome asks the user for permission** before a public page may call `localhost` or the local network (Ollama, LM Studio).
11. **OpenCode's hosted APIs (Console, once "Zen", and Go) refuse a browser's preflight on every inference path.** `OPTIONS` answers 404 with no CORS headers. Only their lists of models answer a browser. See section 4.
12. **OpenCode serves several API styles under one key.** The style goes with the model, and each style has its own base URL (`/inference/openai/v1`, `/inference/anthropic/v1`, `/inference/google/v1beta`). Its list of models names the style and base URL per model, and holds image input and effort levels. This does not fit "one API style per endpoint" or one fixed path for the list.

## 1. Calls from a browser and the list of models

### Table

"Preflight" is the answer to `OPTIONS` with `Access-Control-Request-Method: POST` and the request headers named. "ACAO" is `access-control-allow-origin`. All rows are curl, unless marked.

| Endpoint | Preflight | Allowed request headers | Opt-in | 401 without key carries ACAO | List of models |
|---|---|---|---|---|---|
| Anthropic `https://api.anthropic.com/v1/messages` | 200, ACAO `*`, only when `anthropic-dangerous-direct-browser-access` is among the requested headers. Without it: 400 and no ACAO | Echoes what was asked: `x-api-key`, `authorization`, `anthropic-version`, `content-type`, the opt-in header | `anthropic-dangerous-direct-browser-access: true` | Yes, with the opt-in header. No, without it | `GET /v1/models`, key needed |
| OpenAI `https://api.openai.com/v1/chat/completions` | 200, ACAO echoes the origin | Echoes `authorization,content-type` | None | Yes (`*`) | `GET /v1/models`, key needed |
| OpenAI `https://api.openai.com/v1/responses` | 200, ACAO `*` | Echoes `authorization,content-type` | None | Yes (`*`) | Same list |
| OpenRouter `https://openrouter.ai/api/v1/chat/completions`, `/responses`, `/messages` | 204, ACAO `*` | A fixed list. It holds `Authorization`, `X-Api-Key`, `Content-Type`, `HTTP-Referer`, `X-Title`, `X-Stainless-*`. It does **not** hold `anthropic-version` or `anthropic-dangerous-direct-browser-access` | None | Yes (`*`) | `GET /api/v1/models`, answers 200 **without a key** |
| Gemini `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | 200, ACAO echoes the origin | Echoes `authorization,content-type` | None | Not seen: a `POST {}` without key answered 400 "model is not specified", with ACAO | `GET /v1beta/openai/models`. Without a key it answers 404, with ACAO |
| Groq `https://api.groq.com/openai/v1/chat/completions` | 204, ACAO `*` | Echoes | None | Yes | `GET /openai/v1/models`, key needed |
| Mistral `https://api.mistral.ai/v1/chat/completions` | 200, ACAO `*` | Fixed list with `Authorization`, `Content-Type` | None | Yes | `GET /v1/models`, key needed |
| Together `https://api.together.xyz/v1/chat/completions` | 200, ACAO `*` | Echoes | None | List: yes. `POST {}` without key answered 404 with ACAO (not followed up) | `GET /v1/models`, key needed |
| DeepSeek `https://api.deepseek.com/chat/completions` (also under `/v1`) | 200, ACAO echoes the origin, `allow-credentials: true` | Echoes | None | Yes | `GET /models`, key needed |
| DeepSeek, Anthropic style `https://api.deepseek.com/anthropic/v1/messages` | 200, ACAO echoes the origin | Echoes `x-api-key`, `anthropic-version`, `content-type`, the opt-in header | None seen | Yes | `GET /anthropic/v1/models` answered 401 without key. Whether a list is there: not verified |
| xAI `https://api.x.ai/v1/chat/completions`, `/v1/messages` | 200, ACAO `*` | `*` (see the note on `Authorization` below) | None | Yes | `GET /v1/models`, key needed |
| Cerebras `https://api.cerebras.ai/v1/chat/completions` | 200, ACAO `*` | Echoes | None | List: 403 with ACAO. `POST`: 401 **without** ACAO | `GET /v1/models` |
| Fireworks `https://api.fireworks.ai/inference/v1/chat/completions` | 200, ACAO `*` | `Authorization, Content-Type` | None | Yes | `GET /inference/v1/models`, key needed |
| OpenCode Console `https://opencode.ai/inference/openai/v1/chat/completions`, `/openai/v1/responses`, `/anthropic/v1/messages`, `/google/v1beta/models/<model>:generateContent` | **404, no CORS headers**, for every set of asked headers | None | None | No. A 400 or 401 without key carries no ACAO | `GET /inference/v1/models`, answers 200 **without a key**, ACAO `*` |
| OpenCode Go, the same paths under `https://opencode.ai/inference/go` | **404, no CORS headers** | None | None | No. 401 "OpenCode Go requires an API key", no ACAO | `GET /inference/go/v1/models`, 200 without a key, ACAO `*` |
| Ollama, local `http://localhost:11434/v1/...` | Not run (no Ollama on this machine). From source: origin must be on its list | `Authorization`, `Content-Type`, `User-Agent`, `Accept`, `X-Requested-With`, `OpenAI-Beta`, `x-stainless-*`. **Not** `x-api-key`, `anthropic-version` | `OLLAMA_ORIGINS` for other origins | Not run | `GET /v1/models`, no key |
| LM Studio, local `http://localhost:1234/v1/...` | Not run | Not verified | The server setting "Enable CORS" | Not run | `GET /v1/models` |

### Anthropic

- docs: "A request sent directly from a browser is a cross-origin (CORS) request. The API accepts one only when it includes the `anthropic-dangerous-direct-browser-access: true` header." https://platform.claude.com/docs/en/manage-claude/authentication (section "Requests sent from a browser")
- docs, same section: Legacy zero data retention and HIPAA readiness block browser requests even with that header. "For a blocked request, the API returns a 401 `authentication_error`, even though the credential is valid. The error's message begins `CORS requests are not allowed for this Organization`." No Console setting overrides it.
- docs, same section: both rules apply only to requests that carry an `Origin` header.
- docs: Anthropic advises against browser calls and names the acceptable case as developing on your own computer, with a key scoped to one workspace and a short expiry. https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript (section "Browser usage")
- curl: a preflight that asks for `x-api-key,anthropic-version,content-type` without the opt-in header gets `400` and no `access-control-allow-origin`. With the opt-in header among the asked headers it gets `200`, `access-control-allow-origin: *`, `access-control-allow-headers` echoing the asked headers, `access-control-max-age: 7200`. `authorization` in place of `x-api-key` is echoed the same way.
- curl: `GET /v1/models` and `POST /v1/messages` without a key and with the opt-in header: `401`, `access-control-allow-origin: *`, body `{"type":"error","error":{"type":"authentication_error","message":"x-api-key header is required"}}`. Without the opt-in header: the same 401 with no `access-control-allow-origin`, which a browser shows as a network failure.
- docs: list of models is `GET /v1/models`. Query: `limit` (default 20, 1 to 1000), `after_id`, `before_id`, `lifecycle[]`. The answer holds `data`, `first_id`, `last_id`, `has_more`. https://platform.claude.com/docs/en/api/models/list
- docs: each entry holds `id`, `display_name`, `type`, `created_at`, `lifecycle` (`active`, `deprecated`, `retired`), `line`, `max_input_tokens`, `max_tokens`, `deprecated_at`, `retires_at`, and `capabilities` ("ModelCapabilities or null"). One model: `GET /v1/models/{model_id}`. https://platform.claude.com/docs/en/api/models/retrieve
- docs: the docs' examples for the list send `Authorization: Bearer $ANTHROPIC_API_KEY`; the examples for Messages send `x-api-key`. Same pages.
- docs: the `anthropic-version` header is required for API requests. The newest is `2026-10-21`; `2023-06-01` is the one before. In `2026-10-21`: "The `temperature`, `top_p`, and `top_k` request parameters are removed. A request that sends any of them returns a 400 error on every model." https://platform.claude.com/docs/en/api/versioning

### OpenAI

- docs: the server is `https://api.openai.com/v1` and the key goes in `Authorization: Bearer`. OpenAI's OpenAPI spec, https://github.com/openai/openai-openapi (`openapi.json`, commit `832ebbf92b` of 2026-12-29).
- docs: `GET /models` takes `limit` (default 10,000), `order`, `after`. The Model object holds only `id`, `object`, `created`, `owned_by`, `shutdown_date`. Same spec, schema `Model`. So the list says nothing about images or effort.
- OpenAI's docs on calling from a browser (the SDK's `dangerouslyAllowBrowser`): not read. The curl rows above are the only evidence.

### OpenRouter

- docs: the key goes in `Authorization: Bearer`. "For clients built on the Anthropic SDK, you can also send an API key (not an access token) in the `x-api-key` header." https://openrouter.ai/docs/llms-full.txt (section "Accepted credentials")
- docs: OpenRouter has three styles: `/api/v1/chat/completions`, `/api/v1/responses` and the Anthropic style `/api/v1/messages`. Same file, and each model's `endpoints` field.
- curl: `GET https://openrouter.ai/api/v1/models` answers 200 without a key, with ACAO `*`. 491 entries.
- docs: the list takes the query filters `input_modalities`, `supported_parameters`, `endpoints`, `limit` (default 500, at most 1000), `offset`. https://openrouter.ai/docs/api/api-reference/models/get-models
- curl: `?input_modalities=image` works without a key.
- curl: when the request carries an `anthropic-version` header, the list comes in Anthropic's shape, but with `"capabilities": null` and ids such as `anthropic/moonshotai/kimi-k3.2-flash[1m]`. So in the Anthropic style OpenRouter's list gives no capabilities.
- curl: the preflight's `access-control-allow-headers` is a fixed list without `anthropic-version`. A browser call that sends `anthropic-version` should fail the preflight. Not tried in a browser.

### Gemini's OpenAI-compatible endpoint

- docs: base URL `https://generativelanguage.googleapis.com/v1beta/openai/`, key as `Authorization: Bearer`. List: `GET .../v1beta/openai/models`; one model: `GET .../v1beta/openai/models/{id}`. The docs show only `id` of an entry. The page says nothing about browsers or CORS. "Support for the OpenAI libraries is still in beta". https://aistudio.google.com/docs/openai (the old address `https://ai.google.dev/gemini-api/docs/openai` redirects there)

### Groq, Mistral, Together, DeepSeek, xAI

- Groq, docs: list at `GET https://api.groq.com/openai/v1/models`. The example entry holds `id`, `object`, `created`, `owned_by`, `active`, `context_window`, `public_apps`. Nothing on images or effort. https://console.groq.com/docs/api-reference
- Mistral, docs: `GET /v1/models`. An entry holds, among others, `capabilities` (booleans, among them `vision`, `reasoning`, `completion_chat`, `ocr`), `reasoning_efforts`, `max_images`, `max_context_length`. https://docs.mistral.ai/api/endpoint/models
- DeepSeek, docs: Anthropic-style base URL `https://api.deepseek.com/anthropic`. "Authenticate with either `x-api-key: <API_KEY>` or `Authorization: Bearer <API_KEY>`." `anthropic-version` is ignored. https://api-docs.deepseek.com/guides/anthropic_api
- xAI, curl: `access-control-allow-headers: *`. The Fetch spec says: "A CORS non-wildcard request-header name is a header name that is a byte-case-insensitive match for `Authorization`" (https://fetch.spec.whatwg.org/), and MDN: "The `Authorization` header doesn't accept wildcard and always needs to be listed explicitly." (https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Headers). Not tried in a browser. xAI's docs were not read.

### Local: Ollama

- docs: OpenAI-compatible base URL `http://localhost:11434/v1/`, with `/v1/chat/completions`, `/v1/responses`, `/v1/models`. "The client requires an API key value, but Ollama ignores it." https://docs.ollama.com/api/openai-compatibility
- docs: Anthropic-compatible endpoint `http://localhost:11434/v1/messages`. Key in `Authorization: Bearer` or `x-api-key`. "The local server does not validate API keys." No list of models in Anthropic's shape is described. https://docs.ollama.com/api/anthropic-compatibility
- docs: "Ollama allows cross-origin requests from `127.0.0.1` and `0.0.0.0` by default." "Additional origins can be configured with `OLLAMA_ORIGINS`." On macOS: `launchctl setenv`, then restart the app. https://docs.ollama.com/faq
- source: the default list is `http://` and `https://` for `localhost`, `127.0.0.1` and `0.0.0.0`, each with any port, plus `app://*`, `file://*`, `tauri://*`, `vscode-webview://*`, `vscode-file://*`. `OLLAMA_ORIGINS` is a comma-separated list added to these. https://github.com/ollama/ollama/blob/main/envconfig/config.go (`AllowedOrigins`, commit `7da54c3804` of 2026-12-29)
- So the hosted app's origin is not on the default list and needs `OLLAMA_ORIGINS`. An origin of the form `tauri://...` is on it.
- source: the CORS `AllowHeaders` are `Authorization`, `Content-Type`, `User-Agent`, `Accept`, `X-Requested-With`, `OpenAI-Beta` and `x-stainless-*`. `x-api-key`, `anthropic-version` and `anthropic-dangerous-direct-browser-access` are not among them. https://github.com/ollama/ollama/blob/main/server/routes.go (`corsConfig`). A browser call in the Anthropic style with those headers should fail the preflight. Not run.
- source: `/v1/models` entries hold only `id`, `object`, `created`, `owned_by`. https://github.com/ollama/ollama/blob/main/openai/openai.go (`type Model`)

### Local: LM Studio

- docs: OpenAI-compatible endpoints `GET /v1/models`, `POST /v1/chat/completions` ("text and images"), `POST /v1/responses`. The examples use `http://localhost:1234/v1`. https://lmstudio.ai/docs/developer/openai-compat
- docs: server setting "Enable CORS": "Enable Cross-Origin Resource Sharing (CORS) to allow applications from different origins to access the API." Also "Require Authentication" (a token in `Authorization`) and "Serve on Local Network". The page does not give the defaults. https://lmstudio.ai/docs/developer/core/server/settings
- docs: Anthropic-compatible `POST /v1/messages` at `http://localhost:1234`. "LM Studio accepts both `x-api-key` and the standard `Authorization: Bearer <token>` header." No list of models in that style. https://lmstudio.ai/docs/developer/anthropic-compat

### Anthropic-style endpoints besides Anthropic

| Provider | Path | Key | List in Anthropic's shape | Browser note |
|---|---|---|---|---|
| OpenRouter | `https://openrouter.ai/api/v1/messages` (docs) | `Authorization: Bearer` or `x-api-key` (docs) | Only when `anthropic-version` is sent, and then `capabilities` is `null` (curl) | Preflight does not allow `anthropic-version` (curl) |
| DeepSeek | `https://api.deepseek.com/anthropic` + `/v1/messages` (docs) | `x-api-key` or Bearer (docs) | Not verified | Preflight allows the Anthropic headers (curl) |
| Ollama | `http://localhost:11434/v1/messages` (docs) | Not checked locally (docs) | None described | CORS headers do not allow `x-api-key` or `anthropic-version` (source) |
| LM Studio | `http://localhost:1234/v1/messages` (docs) | `x-api-key` or Bearer (docs) | None described | Not verified |
| xAI | `https://api.x.ai/v1/messages` answers `OPTIONS` with `allow: POST` (curl) | Not verified | Not verified | Docs not read |
| OpenCode Console and Go | `https://opencode.ai/inference/anthropic/v1/messages` and `https://opencode.ai/inference/go/anthropic/v1/messages` (docs) | `Authorization: Bearer` (docs). `x-api-key` for Messages: not verified | `GET .../anthropic/v1/models`, entries hold only `type`, `id`, `display_name`, `created_at` (curl) | Preflight on `/messages` is a 404 without CORS headers (curl) |

## 2. Effort levels and image support

### Anthropic style

Effort:

- docs: the field is `output_config.effort` in the body of `POST /v1/messages`. "With no value, the model's default level applies." https://platform.claude.com/docs/en/build-with-claude/effort
- docs: the values are `low`, `medium`, `high`, `xhigh`, `max`. Same page, "Effort levels".
- docs: models that take it: Claude Fable 5.2, 5.1, 5; Mythos 5.2, 5.1, 5, Preview; Opus 5.6, 5.5, 5, 4.8, 4.7, 4.6, 4.5; Sonnet 5.6, 5.5, 5, 4.6; Haiku 5.5. Same page, "Availability". Claude Haiku 4.5 reads images but is not in this list (https://platform.claude.com/docs/en/build-with-claude/vision).
- docs: "Claude 4.7 and later models support both levels [`max` and `xhigh`]. The only other models that support `max` are Claude Mythos Preview, Claude Opus 4.6, and Claude Sonnet 4.6. They don't support `xhigh`."
- docs: the default is `medium` on Opus 5.6, Opus 5.5, Sonnet 5.6 and Haiku 5.5, and `high` on every other model that supports effort. "Setting the effort parameter to the model's default produces exactly the same behavior as omitting it."
- docs, effort and thinking: "The `thinking` parameter controls whether Claude thinks in thinking blocks before answering; the `effort` parameter controls how much work Claude puts into the whole response, which in adaptive mode includes how often and how deeply it thinks." Effort "works with or without thinking". `adaptive` is a thinking mode, not an effort value.
- docs: on several models adaptive thinking is always on (Fable 5.2, Opus 5.6, Opus 5.5, Sonnet 5.6), and `thinking: {"type": "disabled"}` returns a 400 there. Omitting the `thinking` field is always accepted in the cases the page lists.
- docs: thinking counts toward `max_tokens`, so the limit must leave room for it. At `high` and above the page advises a large `max_tokens`.
- What the API answers when `output_config.effort` is sent to a model that does not support effort: not verified.

Capabilities in the list of models (docs, https://platform.claude.com/docs/en/api/models/list):

- `capabilities.image_input.supported`: "Whether the model accepts image content blocks."
- `capabilities.effort.supported`, and `capabilities.effort.low.supported`, `.medium.supported`, `.high.supported`, `.max.supported`, `.xhigh.supported`. `xhigh` is "CapabilitySupport or null".
- `capabilities.thinking.supported` and `capabilities.thinking.types.adaptive`, `.enabled`, `.disabled`, `.between_tools`, each with `supported`. `disabled` is "False exactly when a request that sends it gets a 400 from this model."
- `capabilities.structured_outputs.supported`, `capabilities.pdf_input.supported`.
- `capabilities` itself is "ModelCapabilities or null". "Keys are always present for all known capabilities."

Images (docs, https://platform.claude.com/docs/en/build-with-claude/vision):

- Block shape: `{"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": "<base64>"}}` inside the `content` array of a `user` message. Other sources are `url` and `file`.
- Formats: `image/jpeg`, `image/png`, `image/gif`, `image/webp`.
- Several images go as several `image` blocks in one request. The page advises a short text label before each (`Image 1:`, `Image 2:`) and says "Claude works best when images come before text."
- Count: 100 images per request for models with a 200k-token context window, 600 for all other models.
- Size: at most 8000x8000 px per image, and 10 MB per image (base64-encoded) on the Claude API. The whole request is at most 128 MB.
- More than 20 images in one request: a stricter limit per image applies. To stay under it, "resize each image so that neither dimension exceeds 3,000 px, or keep the request to 20 or fewer image and document blocks."
- The model downscales large images itself: long edge at most 2,576 px (Claude 4.7 and later) or 1,568 px (other models). Cost is `⌈width / 28⌉ × ⌈height / 28⌉` tokens, at most 4,784 or 1,568 per image.

### OpenAI style

Effort:

- docs: Chat Completions takes the top-level `reasoning_effort`. Responses takes `reasoning.effort`. Both use the same schema. OpenAI's OpenAPI spec, schema `ReasoningEffort`.
- docs: the enum is `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`. "Supported values and defaults depend on the model and API." Same schema.
- docs, same schema: "The schema lists `medium` as the default. If you omit this field, the model's default can be `none`." And: "The same model can accept `max` on Responses and reject it on Chat Completions. Chat Completions can reject an explicit `null`."
- docs, per model (https://developers.openai.com/api/docs/guides/reasoning): GPT-6 Astra does not support `none`. GPT-6.1 Sol supports neither `none` nor `minimal`. GPT-6.2 Astra and Sol reject `none`. GPT-6.3 Astra takes `low` to `xhigh` on Chat Completions and also `max` on Responses. `gpt-5.4` rejects `minimal`.
- docs, same guide: an unsupported value returns HTTP 400. For `max` on Chat Completions the code is `unsupported_value`.
- What happens when the field is sent to a model that does not reason: the guide does not say. Not verified.
- docs: `GET /v1/models` says nothing about images or effort (see section 1).

Images:

- docs, Chat Completions: a content part `{"type": "image_url", "image_url": {"url": "data:image/png;base64,<base64>", "detail": "auto"}}`. `detail` is `auto`, `low`, `high` or `original`. OpenAPI spec, schema `ChatCompletionRequestMessageContentPartImage`.
- docs, Responses: `{"type": "input_image", "image_url": "data:image/jpeg;base64,<base64>", "detail": "auto"}`. Here `image_url` is a string, not an object. OpenAPI spec, schema `InputImageContent`.
- docs: formats PNG, JPEG, WEBP, non-animated GIF. "Up to 512 MB total payload per request". "Up to 1,500 images per request". Images over 30,000 patches after resizing are rejected. https://developers.openai.com/api/docs/guides/images-vision

### What the compatible providers add

OpenRouter:

- curl: each entry of `GET /api/v1/models` holds `architecture.input_modalities` (for example `["text","image","file"]`), `supported_parameters` (for example `"reasoning"`, `"reasoning_effort"`, `"response_format"`, `"structured_outputs"`), `endpoints` (the styles that serve the model), `pricing` (price per token, as strings) and `reasoning`.
- docs: `reasoning.supported_efforts`: "Allowed reasoning effort values for this model, in descending effort order (highest first)." `reasoning.default_effort`. `reasoning.mandatory`: "When true, reasoning cannot be disabled and effort "none" is rejected." The `reasoning` field is left out for models that do not reason. https://openrouter.ai/docs/api/api-reference/models/get-models
- curl, examples on 2026-12-29: `anthropic/claude-opus-5.6` has `supported_efforts` `max, xhigh, high, medium, low`; `google/gemini-3.8-flash` has `high, medium, low`; `openai/gpt-5.5` has `xhigh, high, medium, low, none`; `openai/gpt-5` has `high, medium, low, minimal`. 357 of 491 entries list `image` as an input.
- docs: Chat Completions takes both `reasoning_effort` ("Shorthand for setting reasoning effort. Equivalent to setting reasoning.effort.") and `reasoning.effort`, with the values `max`, `xhigh`, `high`, `medium`, `low`, `minimal`, `none`. https://openrouter.ai/docs/api/api-reference/chat/send-chat-completion-request
- docs: for a model that takes a token budget, OpenRouter turns the effort into a share of the output limit. https://openrouter.ai/docs/guides/best-practices/reasoning-tokens
- What OpenRouter answers when effort is sent to a model without reasoning: the docs do not say. Not verified.
- docs, images: "The number of images you can send in a single request varies per provider and per model." It recommends "sending the text prompt first, then the images", the opposite of Anthropic's advice. https://openrouter.ai/docs/guides/overview/multimodal/image-understanding

Gemini's compatible endpoint (docs, https://aistudio.google.com/docs/openai):

- `reasoning_effort` takes `minimal`, `low`, `medium`, `high`, `xhigh`, and `none` for 2.5 models only. It maps to Gemini's thinking level or budget. "Reasoning cannot be turned off for Gemini 3 or Gemini 4 models."
- A value a model does not take returns `400 INVALID_ARGUMENT` (the page's example is `minimal` on most Gemini 4 models). `xhigh` is taken by three Gemini 4 models only.
- Image: `image_url` with a `data:image/jpeg;base64,...` URL, as in Chat Completions. Limits on size and count: not stated on that page.

Groq:

- docs: `reasoning_effort` per model: Qwen 3.8 27B takes `none`, `default`, `low`, `medium`, `high`; Muse Spark Open takes `low`, `medium`, `high`, `xhigh`; GPT-OSS 20B and 120B take `low`, `medium`, `high`. The page does not say what an unsupported value does. https://console.groq.com/docs/reasoning
- docs, images: two models read images. At most 3 images per request on `qwen/qwen3.8-27b`, 5 on `meta-models/muse-spark-open`. "Maximum allowed size for a request containing an image URL as input is 20MB." https://console.groq.com/docs/vision

Ollama:

- docs: `reasoning_effort` and `reasoning.effort` are supported. The values are names defined by the model, plus aliases: without model metadata, `minimal` maps to `low`, and `xhigh` or `ultra` to `max`. On a model that only switches thinking on or off, any effort means on and `none` means off. https://docs.ollama.com/api/openai-compatibility
- source: any other value is an error: `invalid reasoning value: ... (must be "minimal", "low", "medium", "high", "xhigh", "ultra", "max", or "none")`. https://github.com/ollama/ollama/blob/main/openai/openai.go (`ThinkingFromReasoningEffort`)
- docs: in both styles, base64 images are supported and image URLs are not. In the Anthropic style, `output_config.effort` is supported "with model-defined names" and `budget_tokens` is accepted but not enforced. https://docs.ollama.com/api/anthropic-compatibility

DeepSeek, Anthropic style (docs, https://api-docs.deepseek.com/guides/anthropic_api):

- `output_config`: "Only `effort` is supported". `thinking`: `enabled` and `disabled`; `adaptive` is treated as `enabled`.
- `deepseek-flash` reads images. `deepseek-v4-pro` does not: it replaces each image with "[Unsupported Image]" and returns no error. An image test that only checks for a 200 would pass there.

Mistral: the list holds `reasoning_efforts` and `max_images` per model (docs, see section 1). How `reasoning_effort` is treated in a request: not read.

## 3. The hosted app's content security policy

### What is in the repo

| Place | Finding |
|---|---|
| `index.html` | No `<meta http-equiv="Content-Security-Policy">`. |
| `public/_headers` | Only `Cache-Control` for `/sw.js`, `/index.html` and `/assets/*`. No `Content-Security-Policy`. |
| `vite.config.ts` | No `server.headers`, no CSP plugin. |
| Hosting | Cloudflare Pages, project uploaded by `.github/workflows/deploy.yml` with `wrangler pages deploy dist`. `README.md` line 60 and 71. No `functions/` folder and no `wrangler.toml`, so no code of ours adds headers. |
| Other hosts | No `vercel.json`, `netlify.toml`, `firebase.json`, nginx or Caddy file. `public/_redirects` is for Netlify. |
| Service worker | Made by `vite-plugin-pwa` in `vite.config.ts`: Workbox precaching of the app's own files. No `runtimeCaching` and no fetch handler of ours in `src`. |
| `src-tauri/tauri.conf.json` | No `app.security` key at all, so no `csp`. |
| `src-tauri/capabilities/main-window.json` | Only `core:event`, `core:window`, `dialog` and `fs` permissions. No HTTP permission. |
| `src-tauri/Cargo.toml` | No `tauri-plugin-http`. |

### Hosted web app

- **Policy today:** none in the repo. Cloudflare's docs for `_headers` list no CSP that Pages adds by itself (https://developers.cloudflare.com/pages/configuration/headers/).
- **Would a `fetch` to a typed base URL be allowed:** yes, as far as CSP goes. With no policy, only CORS, mixed content and the local-network rules below apply.
- **What would have to change:** nothing today. If a policy is added later, its `connect-src` must cover the typed origins (next heading).
- Not checked: the headers the live site really sends, and whether a rule in the Cloudflare dashboard adds any. The live site was not called, since its address holds the project's name.

### Desktop app

- **Policy today:** none. Tauri docs: "The CSP protection is only enabled if set on the Tauri configuration file." https://v2.tauri.app/security/csp/
- **Would a `fetch` be allowed:** the web view's own `fetch` is not blocked by a policy. It is still a browser call, so the endpoint's CORS rules apply to the desktop app's origin.
- **What would have to change:** nothing for the browser code path. If a `csp` is added to `tauri.conf.json`, its `connect-src` must hold Tauri's own entries (the docs' example has `ipc: http://ipc.localhost`) and the typed origins.
- For calls from the Rust side (point 5 under "Yet to settle"): `tauri-plugin-http` would have to be added, with the permission `http:default` and an `allow` list of URL patterns. Its default "does not allow explicitly any origins to be fetched". The docs show `https://*.tauri.app` as a pattern. https://v2.tauri.app/plugin/http-client/

### What `connect-src` must hold for typed HTTPS origins

- MDN: `connect-src` governs `fetch()`, `XMLHttpRequest`, `WebSocket`, `EventSource` and `sendBeacon()`. "If this directive is absent, the user agent will look for the `default-src` directive." https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src
- MDN: "Fetch directives can list a scheme, like `https:`, to allow resources that are served using that scheme." https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP. So `connect-src 'self' https:` allows every HTTPS origin, which is the only way to cover a host that is not known beforehand.
- CSP spec: "the source expressions `https:` and `https://example.com/` do not match the URL `http://example.com/`." https://www.w3.org/TR/CSP3/ (6.7.2.9). So `https:` does not cover `http://localhost:11434`. That needs its own entries, such as `http://localhost:*` and `http://127.0.0.1:*`.
- CSP spec: a host pattern of `*` matches any host that is a domain. Same spec, host-part matching. Which schemes a bare `*` covers was not read to the end.
- CSP spec: a policy in a `<meta>` tag supports `connect-src`. Only `report-uri`, `frame-ancestors` and `sandbox` are not supported there. Same spec, section on the `meta` element.
- CSP spec: "adding additional policies to the list of policies to enforce can only further restrict the capabilities of the protected resource." Same spec, 8.1. So a strict header cannot be loosened by a second policy.

### An HTTPS page calling `http://localhost`

Mixed content:

- MDN: `fetch()` and `XMLHttpRequest` to `http:` from an HTTPS page are blocked. But: "Local resources are considered to be from secure origins, just like HTTPS origins. This includes `file:` URLs, and content accessed from loopback addresses such as `http://127.0.0.1/` or `http://localhost/`." https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Mixed_content
- So `http://localhost:11434` and `http://127.0.0.1:1234` are not mixed content by that rule. Which browser versions follow it: not verified, the page's compatibility table was not read. Safari in particular: not verified.
- An address on the local network, such as `http://192.168.1.20:1234` for LM Studio on another machine, is not loopback and is mixed content, unless the permission below is granted.

Local network access (Chrome):

- Chrome docs: a "local network request" is "any request *from* the public network *to* a local network or loopback destination." Chrome shows a permission prompt for it, launched in Chrome 142. It covers `fetch()`. "The ability to request this permission is restricted to secure contexts." It replaces the earlier Private Network Access preflights. https://developer.chrome.com/blog/local-network-access
- MDN: the permissions are named `loopback-network` and `local-network` (old alias `local-network-access`) and can be asked with `navigator.permissions.query`. "If granted, the permissions additionally relax mixed content blocking for local network requests." A private IP literal or a `.local` name is recognized by itself; for other names the request option `targetAddressSpace: "local"` or `"loopback"` tells the browser. https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Local_network_access
- So the hosted app calling Ollama in Chrome needs three things: the origin in `OLLAMA_ORIGINS`, the user's "allow" on Chrome's prompt, and no CSP in the way.
- What `fetch` rejects with when the user denies: not stated on either page. Firefox and Safari: not verified.

## 4. OpenCode Zen and OpenCode Go

### What they are

- docs: the name "Zen" is no longer in opencode's docs. `https://opencode.ai/docs/zen/` redirects (301) to `https://opencode.ai/docs/console/models/`, and `https://opencode.ai/docs/go/` to `https://opencode.ai/docs/console/go/` (curl). The pages speak of "OpenCode Console" and "OpenCode Models". That Zen is the earlier name of the Console's pay-as-you-go models follows from the redirect only; no page says so.
- docs: the Console is "an optional service that provides additional benefits to using OpenCode, on your own or as a team." https://opencode.ai/docs/console/
- docs, Console models (the former Zen): "OpenCode Console provides a list of models tested and verified by the OpenCode team." "Console uses pay-as-you-go pricing." Credits are bought beforehand, with a fee of 4.6% + $0.31 per purchase. The models are those of OpenAI, Anthropic, Google, xAI and many open models. https://opencode.ai/docs/console/models/
- docs, Go: a monthly subscription for open coding models. Go is $10 a month, Go Plus $40, Go Teams $20 per member. Usage is capped per 5 hours (20% of the monthly allowance), per week (50%) and per month. It is "designed for OpenCode and other coding agents that produce similar types of requests." https://opencode.ai/docs/console/go/
- curl: the Console list holds 145 entries, 93 of them of type `chat`. The Go list holds 42 entries, 34 of them `chat`. Go's list also holds a few models of Anthropic, OpenAI, Google and xAI (for example `claude-haiku-5-5`), each with its own monthly cap in `go.monthly_usage`.

### Base URLs and API styles

- docs: pay-as-you-go base is `https://opencode.ai/inference`; Go's is `https://opencode.ai/inference/go`. Under each: `/openai/v1/chat/completions`, `/openai/v1/responses`, `/anthropic/v1/messages`, `/google/v1beta/models/<model>:generateContent` (`:streamGenerateContent` to stream). https://opencode.ai/docs/console/harnesses/ and https://opencode.ai/docs/console/api/inference/
- So one key reaches several styles, and each style has its own base URL. The style goes with the model.
- curl, the style per chat model, from each entry's `recommended_api`. Console: `responses` 36, `chat-completions` 28, `messages` 19, Gemini (`generate-content` and `interactions`) 10. Go: `chat-completions` 21, `responses` 6, `messages` 6, Gemini 1.
- docs, which models: Responses serves the GPT, Grok and Muse models; Messages serves the Claude models and three Qwen models; Gemini's path serves the Gemini models; Chat Completions serves the other open models (DeepSeek, Kimi, GLM, MiniMax, Mistral and more). The full table is on https://opencode.ai/docs/console/models/.
- The docs disagree on whether a model can be called in another style. The inference page: "Each text model is served by one API family". The harnesses page: "Every API serves every paid and Go text model" and "Console sends a request to the model's own endpoint when it speaks that API, and translates it otherwise." Not tried, since it needs a key.
- curl: the older base `https://opencode.ai/zen/v1` still answers (`/models` gives 200; `/chat/completions`, `/responses`, `/messages` answer a `POST`). It is in no doc read today.

### Auth

- docs: "Every request authenticates with an API key, sent as `Authorization: Bearer oc_sk_...`." Each key works in one workspace. https://opencode.ai/docs/console/api/
- docs: for the lists of models, keys go "in `Authorization: Bearer` or `x-api-key`". https://opencode.ai/docs/console/api/models/
- Whether `/anthropic/v1/messages` takes `x-api-key`, and whether `anthropic-version` is needed: the docs do not say. Not verified.
- docs: Go needs a stable session ID in the header `x-opencode-session` for each conversation, and the client's own user agent "not a generic SDK or HTTP library name". https://opencode.ai/docs/console/go/. curl: a `POST` to the old Go path without it answered 400 `MissingSessionID`.
- docs: on Go, a missing or wrong key is a 401, and a key without a subscription a 403. Free chat models work only inside OpenCode: "other clients receive HTTP `403`", even with a key.

### Calls from a browser

All curl, without a key, with `Origin: https://example.com`.

- `OPTIONS` on `/openai/v1/chat/completions`, `/openai/v1/responses`, `/anthropic/v1/messages` and the Gemini path, under both base URLs: **404 and no `access-control-*` header**. The same for the asked headers `authorization,content-type`, for `x-api-key,anthropic-version,content-type`, and for those plus `anthropic-dangerous-direct-browser-access`, and with `x-opencode-session` added.
- `POST` without a key on the same paths: a 400 or 401 with a JSON error and **no `access-control-allow-origin`**.
- So a browser's preflight should fail on every inference path, and the page would see only a network failure. Not tried in a browser, and not with a key.
- The lists of models do answer a browser: `OPTIONS` gives 200 with `access-control-allow-origin: *`, `access-control-allow-headers: Content-Type, Authorization, X-Api-Key, X-Opencode-Org-Id, X-Org-Id, Anthropic-Version`, `access-control-allow-methods: GET, OPTIONS`. `GET` gives 200 without a key, with the same headers.
- The docs say nothing about browsers or CORS.

### The list of models

- docs: `https://opencode.ai/inference/v1/models` (Console models) and `https://opencode.ai/inference/go/v1/models` (Go), in OpenAI's list shape. "A key is optional." Without one the list holds every public model; with one, only the models the key's workspace can use. A third list, `https://opencode.ai/console/api/v1/models`, needs a key. https://opencode.ai/docs/console/api/models/
- curl: the same list is also at `/inference/openai/v1/models`. At `/inference/anthropic/v1/models` it comes in Anthropic's shape (`data`, `has_more`, `first_id`, `last_id`), but each entry holds only `type`, `id`, `display_name`, `created_at`: no capabilities.
- curl, fields of an entry in the OpenAI-shaped list:
  - `id`, `name`, `type` (`chat`, `embedding`, `image`, `video`, `transcription`, `speech`, `decision`, `realtime`), `canonical_id`, `family`.
  - `modalities.input`: for example `["text", "image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"]`. 81 of the 93 Console chat models and 29 of the 34 Go chat models list an image type.
  - `capabilities.reasoning`: `supported`, and where it applies `effort` (the allowed levels), `toggle`, `default`. Examples: `claude-fable-5` has `["low","medium","high","xhigh","max"]`; some open models have `["low","high","max"]`; others have `supported: true` with no levels. 80 Console chat models and 28 Go chat models list levels.
  - `capabilities.temperature`, `.top_p`, `.top_k` (false on the Claude entries), `capabilities.structured_output`.
  - `api`: keyed by style (`chat-completions`, `responses`, `messages`, `generate-content`, `interactions`), each with its `base_url`, for example `"messages": {"base_url": "https://opencode.ai/inference/anthropic/v1"}`. Nearly every chat model lists one style; one Go model (`minimax-m4`) lists two.
  - `recommended_api`: the style to use. Not described in the docs.
  - `limit.context`, `limit.output`, `cost` (US dollars per 1M tokens), and on Go `go.monthly_usage`.
- docs: `modalities`, `capabilities`, `api`, `limit`, `cost` and `go` are described on https://opencode.ai/docs/console/api/models/.

### Effort levels and image input

- The docs of the inference API say nothing on how effort or an image is sent, and give no limit on the size or number of images. https://opencode.ai/docs/console/api/inference/
- Since each path is the provider's own style, each style's own fields would apply (`reasoning_effort`, `reasoning.effort`, `output_config.effort`, and the image shapes of section 2). That is an inference from the docs' wording, not verified.
- What is verified is only what the list says per model: the image types in `modalities.input` and the levels in `capabilities.reasoning.effort` (curl).

### Using the key outside opencode

- docs, Console: a key can be made "for another coding agent", and the docs have setup pages for Claude Code, Codex, Hermes, OpenClaw, Pi and Raycast. https://opencode.ai/docs/console/harnesses/
- docs, Go: "designed for OpenCode and other coding agents that produce similar types of requests." "Traffic is monitored for abuse that degrades the experience for other users." Decision and embedding requests are open to "any client"; chat requests are described for coding agents only. https://opencode.ai/docs/console/go/
- Terms of service, effective Nov 25, 2026, https://opencode.ai/legal/terms-of-service:
  - "You will only use the Services for your own internal use, and not on behalf of or for the benefit of any third party".
  - Not allowed: one who "resells, sublicenses, or otherwise makes the Services, or any account, API key, credentials, or Credits," available to others, "except as expressly approved by OpenCode in writing."
  - Not allowed: "any processes that run or are activated while you are not logged into the Services".
  - "Credits may not be sold, transferred, or shared".
- The terms have no clause that limits a key to OpenCode or to coding agents, and none on a key kept in a browser app. They name neither "Zen" nor "Go". These passages were read through a summarizing fetch, so check the wording on the page before relying on it.

## Not verified

- **No call from a real browser, and none with a key.** Every CORS fact is a curl preflight or an unauthenticated call. Whether a full scan request passes in Chrome and Safari is still to be tried for each endpoint the user picks.
- **Ollama and LM Studio were not run.** Neither is installed on this machine. The Ollama facts are from its docs and source. LM Studio's defaults for "Enable CORS" and the headers it allows are not in its docs.
- **The xAI `Authorization` problem** is the Fetch spec applied to the header seen with curl, not a browser test. xAI's docs were not read (the page moved to `docs.grok.com`).
- **OpenRouter and Ollama refusing `anthropic-version` in a preflight** is from the allowed-headers lists (curl and source), not a browser test.
- **What Anthropic answers when effort is sent to a model without effort support.** Not found in the docs.
- **What OpenAI, OpenRouter and Groq answer when effort is sent to a model that does not reason.** Their docs do not say.
- **Whether `anthropic-version: 2023-06-01` is still accepted and for how long.** The versioning page lists it as the earlier version and gives no end date. A call with it and no key returned a 401 about the key, which proves nothing.
- **OpenAI's own statement on browser calls.** Not read. The curl result is the only evidence.
- **Gemini's list of models:** the fields of an entry beyond `id`, and whether it answers a browser with a key. Without a key it answers 404.
- **DeepSeek's and xAI's list of models in the Anthropic style.** Only a 401 without key was seen.
- **Together:** `POST /v1/chat/completions` with an empty body and no key answered 404. Not followed up.
- **Mistral, Together, DeepSeek (OpenAI style), xAI: how they treat `reasoning_effort`.** Not read.
- **Image limits of Gemini's compatible endpoint, Mistral, Together, DeepSeek, xAI, LM Studio.** Not read.
- **The live site's headers and the Cloudflare dashboard.** Not checked (see section 3).
- **The desktop app's origin.** From memory, not verified: on macOS a Tauri 2 web view runs at `tauri://localhost`. Tauri's config reference was cut off before `useHttpsScheme`. Whether a hosted endpoint accepts that origin follows from its ACAO: `*` covers it, an echoed origin was only seen for `https://example.com`.
- **Whether WebKit in the desktop app lets `tauri://localhost` call `http://localhost`.** Not verified.
- **OpenCode Console and Go:** nothing was tried with a key. Open: whether a real browser call fails as the 404 preflight says; whether `x-api-key` and `anthropic-version` are taken or needed on `/anthropic/v1/messages`; whether a model answers in a style other than its own (the docs disagree); how effort and images are sent and their limits; whether the Console (pay-as-you-go) also needs `x-opencode-session`. That "Zen" is the old name of the Console's models rests on a redirect only. opencode's source on GitHub was not read. The terms were read through a summarizing fetch.
- **Safari and Firefox on `http://localhost` from an HTTPS page, and on local network access.** Not verified.
- **The service worker and cross-origin `POST`s.** The config shows precaching only, so it should not touch them. Not tried in a browser.
