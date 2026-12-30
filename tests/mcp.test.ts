import { describe, expect, test } from "bun:test";
import { handleMcpRequest } from "../src/mcp/server";

describe("@goker/game MCP server", () => {
  test("lists tools & resources and generates + validates a custom geometric character", async () => {
    const toolsRes = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
    });
    const tools = (toolsRes.result as { tools: Array<{ name: string }> }).tools;
    expect(tools.map((t) => t.name)).toContain("create_geometric_character");
    expect(tools.map((t) => t.name)).toContain("validate_story_script");

    const genRes = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "create_geometric_character",
        arguments: {
          id: "viking_chef",
          name: "Viking Chef",
          style: "boss",
          jacket: "#15803d",
        },
      },
    });
    const genText = (
      genRes.result as { content: Array<{ text: string }> }
    ).content[0].text;

    const valRes = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "validate_character",
        arguments: { character: genText },
      },
    });
    const valPayload = JSON.parse(
      (valRes.result as { content: Array<{ text: string }> }).content[0].text,
    );
    expect(valPayload.ok).toBe(true);
    expect(valPayload.id).toBe("viking_chef");
  });

  test("validates POKSCRIPT via MCP", async () => {
    const res = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "validate_story_script",
        arguments: {
          source: `title: MCP Test
aspect: 9:16
realm: skyfall-meadow
cast:
  a: king_classic @ x:200 face:right
0.0s a say "PERKELE!" 1.5s`,
        },
      },
    });
    const data = JSON.parse(
      (res.result as { content: Array<{ text: string }> }).content[0].text,
    );
    expect(data.ok).toBe(true);
    expect(data.beatCount).toBe(1);
  });
});
