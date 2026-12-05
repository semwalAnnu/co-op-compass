export async function extractDocxText(data: ArrayBuffer): Promise<string> {
  const mod: typeof import("mammoth/mammoth.browser") = await import("mammoth/mammoth.browser");
  const mammoth = mod.default ?? mod;
  const result = await mammoth.extractRawText({ arrayBuffer: data });
  return result.value;
}
