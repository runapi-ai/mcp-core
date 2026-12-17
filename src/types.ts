export type ContractField = {
  required?: boolean;
  enum?: unknown[];
  default?: unknown;
  min?: number;
  max?: number;
  minimum?: number;
  maximum?: number;
  // When true, min/max are string-length bounds rather than numeric value bounds.
  length?: boolean;
  type?: string | string[];
  description?: string;
  pattern?: string;
  min_items?: number;
  max_items?: number;
  items?: ContractField;
  properties?: Record<string, ContractField>;
  additionalProperties?: boolean;
};

export type ContractAction = {
  model: string;
  endpoint: string;
  models: string[];
  task_type?: "synchronous" | "asynchronous";
  // The action's public route when it is not `/api/v1/<service>/<endpoint>` —
  // a provider-neutral resource is published at the API root instead.
  path?: string;
  fields_by_model: Record<string, Record<string, ContractField>>;
};

export type Contract = {
  actions: Record<string, ContractAction>;
  retired_models?: Record<string, {
    provider: string;
    versions: { id: string; retired_at?: string; replacement?: string }[];
  }>;
  // LLM-protocol models (chat, responses, embeddings, moderation...). They are
  // served by RunAPI's compatible HTTP API, not by task actions.
  llm_models?: Record<string, { operations: LlmOperation[] }>;
};

export type LlmOperation = {
  name: string;
  protocol: string;
  method: string;
  path: string;
};

export type LlmModelInfo = {
  model: string;
  operations: LlmOperation[];
};

export type ModelInfo = {
  service: string;
  action: string;
  route_action: string;
  model_line: string;
  // Undefined for no-model endpoints (contract actions with models: []).
  model?: string;
  fields: Record<string, ContractField>;
};

export type RunApiTaskResponse = {
  id?: string;
  task_id?: string;
  status?: string;
  state?: string;
  data?: unknown;
  result?: unknown;
  output?: unknown;
  outputs?: unknown;
  url?: string;
  urls?: string[];
  cost_cents?: number;
  amount_cents?: number;
  [key: string]: unknown;
};

export type SearchPromptsParams = {
  modality?: string;
  category?: string;
  tags?: string[];
  q?: string;
  sort?: "relevance" | "newest";
  has_image?: boolean;
  runnable_by?: string;
  model?: string;
  page?: number;
  per_page?: number;
};

export type RunApiPromptEndpoint = {
  service: string;
  action: string;
  model: string;
  path: string;
  request_example?: Record<string, unknown>;
};

export type RunApiPromptMedia = {
  role?: string | null;
  modality?: string | null;
  media_type?: string | null;
  url: string;
  alt_text?: string | null;
  width?: number | null;
  height?: number | null;
};

export type RunApiPromptVariable = {
  name: string;
  default: string;
};

export type RunApiPrompt = {
  id: string;
  title?: string | null;
  // Resolved prompt text, ready to send to a model.
  prompt: string;
  // Original prompt text, including argument tokens when present.
  template: string;
  variables: RunApiPromptVariable[];
  negative_prompt?: string | null;
  language?: string | null;
  modality?: string | null;
  input_kind?: string | null;
  category?: string | null;
  categories: { use: string[]; style: string[]; subject: string[] };
  tags?: string[];
  preview_url?: string | null;
  preview_width?: number | null;
  preview_height?: number | null;
  media?: RunApiPromptMedia[];
  published_at?: string | null;
  eligible_endpoints: RunApiPromptEndpoint[];
};

export type RunApiPromptsResponse = {
  prompts: RunApiPrompt[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    pages: number;
  };
};

export type PollingOptions = {
  timeoutMs?: number;
  intervalMs?: number;
  onProgress?: (task: RunApiTaskResponse) => Promise<void> | void;
};

// Context for looking up one task: the action's public route when the contract
// publishes one, and the caller's cancellation signal.
export type TaskLookupOptions = {
  route?: string;
  signal?: AbortSignal;
};

export type BugReportInput = {
  description: string;
  task_id?: string;
  request_id?: string;
  context?: Record<string, string | number | boolean>;
  source: { client: "runapi-mcp"; version?: string };
};

export type BugReportResponse = {
  bug_report: { report_id: string; reference: string };
};
