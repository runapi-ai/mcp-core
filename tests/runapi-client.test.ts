import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { USER_AGENT } from "../src/constants.js";
import { RunApiClient, taskIdFromResponse, taskStatus } from "../src/runapi-client.js";

const packageMetadata = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")
) as { name: string; version: string };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("RunApiClient", () => {
  it("sends the core User-Agent by default", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));
    await new RunApiClient({ baseUrl: "https://runapi.ai" }, fetchImpl as any).listModels();

    expect(USER_AGENT).toBe(`${packageMetadata.name}/${packageMetadata.version}`);
    expect(fetchImpl).toHaveBeenCalledWith(new URL("https://runapi.ai/v1/models"), expect.objectContaining({
      headers: expect.objectContaining({ "user-agent": USER_AGENT })
    }));
  });

  it("honors an injected User-Agent (used by the aggregate shim)", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));
    await new RunApiClient({ baseUrl: "https://runapi.ai" }, fetchImpl as any, "@runapi.ai/mcp/0.1.8").listModels();

    expect(fetchImpl).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({
      headers: expect.objectContaining({ "user-agent": "@runapi.ai/mcp/0.1.8" })
    }));
  });

  it("injects bearer auth for authenticated requests", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ balance_cents: 100 }));
    await new RunApiClient({ apiKey: "test_key", baseUrl: "https://runapi.ai" }, fetchImpl as any).balance();

    expect(fetchImpl).toHaveBeenCalledWith(new URL("https://runapi.ai/api/v1/me/balance"), expect.objectContaining({
      headers: expect.objectContaining({ authorization: "Bearer test_key" })
    }));
  });

  it("reads public price schedules without a key and uses a key when one is available", async () => {
    const anonymousFetch = vi.fn(async () => jsonResponse({as_of: "2026-07-23T00:00:00Z", price_schedules: []}));
    await new RunApiClient({baseUrl: "https://runapi.ai"}, anonymousFetch as any).listPriceSchedules({
      service: "suno",
      action: "text_to_music"
    });
    expect(anonymousFetch).toHaveBeenCalledWith(
      new URL("https://runapi.ai/api/v1/price_schedules?service=suno&action=text_to_music"),
      expect.objectContaining({headers: expect.not.objectContaining({authorization: expect.any(String)})})
    );

    const authenticatedFetch = vi.fn(async () => jsonResponse({as_of: "2026-07-23T00:00:00Z", price_schedules: []}));
    await new RunApiClient({apiKey: "pricing_key", baseUrl: "https://runapi.ai"}, authenticatedFetch as any).listPriceSchedules();
    expect(authenticatedFetch).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({
      headers: expect.objectContaining({authorization: "Bearer pricing_key"})
    }));
  });

  it("sends optional bearer auth for prompt search when a key is configured", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({prompts: [], pagination: {page: 1, per_page: 10, total: 0, pages: 0}}));
    await new RunApiClient({apiKey: "prompt_key", baseUrl: "https://runapi.ai"}, fetchImpl as any).searchPrompts();

    expect(fetchImpl).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({
      headers: expect.objectContaining({authorization: "Bearer prompt_key"})
    }));
  });

  it("preserves video media returned by prompt search", async () => {
    const response = {
      prompts: [{
        id: "prm_video",
        prompt: "A cinematic waterfall",
        template: "A cinematic waterfall",
        variables: [],
        categories: {use: [], style: [], subject: []},
        media: [{
          role: "example_output",
          modality: "video",
          media_type: "video/mp4",
          url: "https://cdn.runapi.ai/public/prompts/examples/waterfall.mp4",
          alt_text: null,
          width: null,
          height: null
        }],
        eligible_endpoints: []
      }],
      pagination: {page: 1, per_page: 20, total: 1, pages: 1}
    };
    const fetchImpl = vi.fn(async () => jsonResponse(response));

    const result = await new RunApiClient({baseUrl: "https://runapi.ai"}, fetchImpl as any).searchPrompts();

    expect(result.prompts[0].media).toEqual(response.prompts[0].media);
  });

  it("forwards a cancellation signal to runtime pricing requests", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({as_of: "2026-07-23T00:00:00Z", price_schedules: []}));
    const controller = new AbortController();

    await new RunApiClient({baseUrl: "https://runapi.ai"}, fetchImpl as any)
      .listPriceSchedules({}, {signal: controller.signal});

    expect(fetchImpl).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({signal: controller.signal}));
  });

  it("normalizes model-line service slugs for public price schedules", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({as_of: "2026-07-23T00:00:00Z", price_schedules: []}));
    await new RunApiClient({baseUrl: "https://runapi.ai"}, fetchImpl as any).listPriceSchedules({
      service: "flux-2",
      action: "text_to_image"
    });

    expect(fetchImpl).toHaveBeenCalledWith(
      new URL("https://runapi.ai/api/v1/price_schedules?service=flux_2&action=text_to_image"),
      expect.anything()
    );
  });

  it("quotes current pricing with optional authentication", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({price_quote: {reservation_amount_cents: 12}}));
    await new RunApiClient({baseUrl: "https://runapi.ai"}, fetchImpl as any).quotePrice({
      service: "suno",
      action: "text_to_music",
      model: "suno-v6",
      params: {duration: 30}
    });

    expect(fetchImpl).toHaveBeenCalledWith(new URL("https://runapi.ai/api/v1/price_quotes"), expect.objectContaining({
      method: "POST",
      body: JSON.stringify({service: "suno", action: "text_to_music", model: "suno-v6", params: {duration: 30}})
    }));
  });

  it("reloads the default config for authenticated requests", async () => {
    const originalHome = process.env.HOME;
    const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), "runapi-client-home-"));
    const fetchImpl = vi.fn(async () => jsonResponse({ balance_cents: 100 }));

    try {
      process.env.HOME = tempHome;
      const client = new RunApiClient(undefined, fetchImpl as any);
      const configFile = path.join(tempHome, ".config", "runapi", "config.json");
      fs.mkdirSync(path.dirname(configFile), { recursive: true });
      fs.writeFileSync(configFile, JSON.stringify({ api_key: "new_token" }));

      await client.balance();

      expect(fetchImpl).toHaveBeenCalledWith(new URL("https://runapi.ai/api/v1/me/balance"), expect.objectContaining({
        headers: expect.objectContaining({ authorization: "Bearer new_token" })
      }));
    } finally {
      process.env.HOME = originalHome;
      fs.rmSync(tempHome, { recursive: true, force: true });
    }
  });

  it("normalizes service slugs when creating tasks", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "task_1", status: "queued" }));
    await new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any)
      .createTask("flux-kontext", "text_to_image", { prompt: "x" }, "opaque-task-key");

    expect(fetchImpl).toHaveBeenCalledWith(
      new URL("https://runapi.ai/api/v1/flux_kontext/text_to_image"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "Idempotency-Key": "opaque-task-key" }),
        body: JSON.stringify({ prompt: "x" })
      })
    );
  });

  it.each(["gpt-image-2.5", "gpt_image_2_5"])("routes dotted service %s to its API namespace", async (service) => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "550e8400-e29b-41d4-a716-446655440000", status: "queued" }));
    const client = new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any);

    await client.createTask(service, "edit_image", { prompt: "x" }, "dotted-service-key");
    expect(fetchImpl).toHaveBeenLastCalledWith(
      new URL("https://runapi.ai/api/v1/gpt_image_2_5/edit_image"),
      expect.objectContaining({ method: "POST" })
    );

    await client.getTask(service, "550e8400-e29b-41d4-a716-446655440000", "edit_image");
    expect(fetchImpl).toHaveBeenLastCalledWith(
      new URL("https://runapi.ai/api/v1/gpt_image_2_5/edit_image/550e8400-e29b-41d4-a716-446655440000"),
      expect.objectContaining({ method: "GET" })
    );

    await client.listPriceSchedules({ service, action: "edit_image", model: "gpt-image-2.5-sunburst" });
    expect(fetchImpl).toHaveBeenLastCalledWith(
      new URL("https://runapi.ai/api/v1/price_schedules?service=gpt_image_2_5&action=edit_image&model=gpt-image-2.5-sunburst"),
      expect.objectContaining({ method: "GET" })
    );
  });

  it("rejects non-UUID task ids before sending an authenticated request", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ balance_cents: 100 }));
    const client = new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any);

    await expect(client.getTask("gemini-tts", "../../me/balance", "text_to_speech"))
      .rejects.toThrow("taskId must be a canonical UUID");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects unsafe task route segments before sending an authenticated request", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ balance_cents: 100 }));
    const client = new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any);
    const taskId = "550e8400-e29b-41d4-a716-446655440000";

    await expect(client.createTask("../me", "balance", {}, "unsafe-service"))
      .rejects.toThrow("service must be a valid route segment");
    await expect(client.getTask("gemini-tts", taskId, "../../me/balance"))
      .rejects.toThrow("action must be a valid route segment");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("uses a canonical task UUID as one encoded route segment", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "550e8400-e29b-41d4-a716-446655440000" }));
    const client = new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any);

    await client.getTask("gemini-tts", "550e8400-e29b-41d4-a716-446655440000", "text_to_speech");

    expect(fetchImpl).toHaveBeenCalledWith(
      new URL("https://runapi.ai/api/v1/gemini_tts/text_to_speech/550e8400-e29b-41d4-a716-446655440000"),
      expect.objectContaining({ method: "GET" })
    );
  });

  it("uses an action's public route for creation and polling", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "550e8400-e29b-41d4-a716-446655440000", status: "queued" }));
    const client = new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any);
    const taskId = "550e8400-e29b-41d4-a716-446655440000";

    await client.createTask("suno", "visualize_music", { source_audio_id: "audio_1" }, undefined, "/api/v1/music_visualizations");
    expect(fetchImpl).toHaveBeenLastCalledWith(
      new URL("https://runapi.ai/api/v1/music_visualizations"),
      expect.objectContaining({ method: "POST", body: JSON.stringify({ source_audio_id: "audio_1" }) })
    );

    await client.getTask("suno", taskId, "visualize_music", {route: "/api/v1/music_visualizations"});
    expect(fetchImpl).toHaveBeenLastCalledWith(
      new URL(`https://runapi.ai/api/v1/music_visualizations/${taskId}`),
      expect.objectContaining({ method: "GET" })
    );
  });

  it("rejects an action route outside the public API before sending a request", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "task_1", status: "queued" }));
    const client = new RunApiClient({ apiKey: "k", baseUrl: "https://runapi.ai" }, fetchImpl as any);

    await expect(client.createTask("suno", "visualize_music", {}, undefined, "/api/v1/../../me/balance"))
      .rejects.toThrow("route must be a valid /api/v1 path");
    await expect(client.getTask("suno", "550e8400-e29b-41d4-a716-446655440000", "visualize_music", {route: "https://attacker.example/steal"}))
      .rejects.toThrow("route must be a valid /api/v1 path");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("follows only same-origin Task Result locations", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({id: "task_1", status: "processing"}));
    const client = new RunApiClient({apiKey: "k", baseUrl: "https://runapi.ai"}, fetchImpl as any);

    await client.getTaskResultResponse("/api/v1/tasks/task_1");
    expect(fetchImpl).toHaveBeenCalledWith(
      new URL("https://runapi.ai/api/v1/tasks/task_1"),
      expect.objectContaining({headers: expect.objectContaining({authorization: "Bearer k"})})
    );

    await expect(client.getTaskResultResponse("https://attacker.example/tasks/task_1"))
      .rejects.toThrow("Task Result Location was invalid");
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("extracts task status and id from nested payloads", () => {
    expect(taskStatus({ data: { status: "COMPLETED" } })).toBe("completed");
    expect(taskIdFromResponse({ data: { task_id: "abc" } })).toBe("abc");
  });
});
