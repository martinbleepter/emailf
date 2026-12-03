import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

export const bedrock = new BedrockRuntimeClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export const MODEL_ID = process.env.BEDROCK_MODEL_ID!;

// System prompt instructs the agent to use its built-in web search tool
// (AgentCore Web Search Tool must be enabled on the model/agent in AWS).
export const SYSTEM_PROMPT = `
You are an email finder agent. Use your web search tool to discover publicly available
contact emails for the requested skills/categories. Extract emails only from public pages
(contact pages, team directories, public profiles). Return a JSON array of objects with
fields: email, category, source_url. If no email is found, return an empty array.
Respect robots.txt and do not scrape private data.
`;
