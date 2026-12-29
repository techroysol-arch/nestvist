export const aiEnabled = () => !!process.env.OPENAI_API_KEY;

// Calls the OpenAI Responses API. With a schema, returns parsed JSON.
export async function ask({
  instructions,
  input,
  schema,
  search = false,
  timeout = 60000,
}) {
  const { env } = process;
  const model = env.OPENAI_MODEL || "gpt-6-luna";
  const response = await fetch(
    (env.OPENAI_BASE_URL || "https://api.openai.com/v1") + "/responses",
    {
      method: "POST",
      signal: AbortSignal.timeout(timeout),
      headers: {
        Authorization: "Bearer " + env.OPENAI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: search ? env.OPENAI_SEARCH_MODEL || model : model,
        instructions,
        input: typeof input === "string" ? input : JSON.stringify(input),
        store: false,
        ...(search && {
          tools: [{ type: "web_search" }],
          tool_choice: "required",
          max_tool_calls: 8,
          include: ["web_search_call.action.sources"],
        }),
        ...(schema && {
          text: {
            format: { type: "json_schema", name: "result", strict: true, schema },
          },
        }),
      }),
    },
  );
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Error(
      `OpenAI ${response.status}: ${body.error?.message || "request failed"}`,
    );
  if (body.status && body.status !== "completed")
    throw Error("OpenAI response was " + body.status);

  const output = body.output || [];
  const parts = output
    .filter((o) => o.type === "message")
    .flatMap((o) => o.content || []);
  const text = parts
    .filter((p) => p.type === "output_text")
    .map((p) => p.text)
    .join("");
  if (!text) throw Error("OpenAI returned no answer");
  const sources = [
    ...output.flatMap((o) => o.action?.sources || []).map((s) => s.url),
    ...output.map((o) => o.action?.url),
    ...parts.flatMap((p) => p.annotations || []).map((a) => a.url),
  ].filter(Boolean);
  return { text, sources, json: schema ? JSON.parse(text) : undefined };
}
