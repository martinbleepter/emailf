import { NextRequest, NextResponse } from 'next/server';
import dns from 'dns/promises';

export async function POST(req: NextRequest) {
  const { emails } = await req.json();
  if (!emails || !Array.isArray(emails)) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const results = await Promise.all(emails.map(async (email: string) => {
    const trimmed = email.trim().toLowerCase();
    
    // 1. Basic Syntax Check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      return { email: trimmed, status: 'Invalid', reason: 'Bad syntax' };
    }

    // 2. MX Record Check (Does the domain exist and accept mail?)
    const domain = trimmed.split('@')[1];
    try {
      const mxRecords = await dns.resolveMx(domain);
      if (mxRecords && mxRecords.length > 0) {
        return { email: trimmed, status: 'Valid', reason: 'Domain accepts mail' };
      }
      return { email: trimmed, status: 'Invalid', reason: 'No MX records' };
    } catch (error) {
      return { email: trimmed, status: 'Invalid', reason: 'Domain not found' };
    }
  }));

  return NextResponse.json({ results });
}
