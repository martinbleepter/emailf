import { NextRequest, NextResponse } from 'next/server';
import { bedrock, MODEL_ID, SYSTEM_PROMPT } from '../../../lib/bedrock';
import { InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import * as XLSX from 'xlsx';

export async function POST(req: NextRequest) {
  const contentType = req.headers.get('content-type') ?? '';

  // ---- File upload branch ----
  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    const file = form.get('file') as File;
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet);
    const skills = rows.map(r => r.skill ?? r.Skill ?? Object.values(r)[0]).filter(Boolean);

    const prompt = `${SYSTEM_PROMPT}\n\nSkills to find emails for:\n${skills.join('\n')}\n\nReturn JSON array.`;
    const emails = await callBedrock(prompt);
    return NextResponse.json({ emails });
  }

  // ---- Chat branch ----
  const { messages } = await req.json();
  const userText = messages.filter((m: any) => m.role === 'user').map((m: any) => m.content).join('\n');
  const prompt = `${SYSTEM_PROMPT}\n\nUser request:\n${userText}\n\nReturn JSON array of emails.`;

  const emails = await callBedrock(prompt);
  // Also produce a short conversational reply
  const reply = emails.length
    ? `Found ${emails.length} email(s). You can download them as Excel below.`
    : 'No public emails were found for that request. Try a more specific skill or company.';
  return NextResponse.json({ reply, emails });
}

async function callBedrock(prompt: string) {
  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const res = await bedrock.send(command);
  const body = JSON.parse(new TextDecoder().decode(res.body));
  const text = body.content?.[0]?.text ?? '[]';
  try {
    const match = text.match(/\[[\s\S]*\]/);
    return match ? JSON.parse(match[0]) : [];
  } catch {
    return [];
  }
}
