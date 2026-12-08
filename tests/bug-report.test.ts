import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { RunApiClient } from "../src/runapi-client.js";

function fixture(name: string) {
  const canonical = new URL(`../../../../test/fixtures/contracts/feedback_submissions/${name}.json`, import.meta.url);
  const generated = new URL(`./fixtures/contracts/feedback_submissions/${name}.json`, import.meta.url);
  return JSON.parse(fs.readFileSync(fs.existsSync(canonical) ? canonical : generated, "utf8"));
}

describe("RunApiClient reportBug", () => {
  it.each(["201", "replay-200"])("forwards one authenticated report and returns the %s receipt", async (name) => {
    const contract = fixture(name);
    const receipt = {bug_report: {report_id: contract.response.body.feedback.id, reference: contract.response.body.feedback.reference}};
    const fetchImpl = vi.fn<typeof fetch>(async (url, init) => {
      const request = new Request(url, init);
      expect(request.url).toBe("https://runapi.ai/api/v1/bug_reports");
      expect(request.method).toBe("POST");
      expect(request.headers.get("authorization")).toBe("Bearer fixture-credential");
      expect(request.headers.get("idempotency-key")).toBe("report-1");
      expect(await request.json()).toEqual(input);
      return Response.json(receipt, {status: contract.response.status});
    });
    const input = {...contract.request, source: {client: "runapi-mcp" as const, version: "test"}};
    const client = new RunApiClient({baseUrl: "https://runapi.ai", apiKey: "fixture-credential"}, fetchImpl);
    await expect(client.reportBug(input, "report-1")).resolves.toEqual(receipt);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each(["401", "403", "404", "409", "413", "422", "429"])("surfaces the %s error without retrying Rails", async (name) => {
    const contract = fixture(name);
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json(contract.response.body, {
      status: contract.response.status, headers: contract.response.headers
    }));
    const client = new RunApiClient({baseUrl: "https://runapi.ai", apiKey: "fixture-credential"}, fetchImpl);
    await expect(client.reportBug({...contract.request, source: {client: "runapi-mcp"}}, "report-1"))
      .rejects.toMatchObject({status: contract.response.status, message: contract.response.body.error});
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("requires credentials before attempting submission", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const client = new RunApiClient({baseUrl: "https://runapi.ai"}, fetchImpl);
    await expect(client.reportBug({description: "A bug", source: {client: "runapi-mcp"}}, "report-1")).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
