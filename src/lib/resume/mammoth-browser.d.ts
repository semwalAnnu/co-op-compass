declare module "mammoth/mammoth.browser" {
  type Result = { value: string; messages: unknown[] };
  export function extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<Result>;
  const mammoth: { extractRawText: typeof extractRawText };
  export default mammoth;
}
