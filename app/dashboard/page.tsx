'use client';
import { useState } from 'react';
import { UserButton, useUser } from '@clerk/nextjs';

export default function Dashboard() {
  const { user } = useUser();
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');

    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: next }),
    });
    const data = await res.json();
    if (data.reply) setMessages([...next, { role: 'assistant', content: data.reply }]);
    if (data.emails) setResults(data.emails);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/agent', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.emails) setResults(data.emails);
    setUploading(false);
  }

  async function downloadExcel() {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emails: results }),
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'emails.xlsx'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-white text-[#2D2D34] p-6 max-w-4xl mx-auto">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-semibold">Email Finder</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm">{user?.fullName ?? user?.primaryEmailAddress?.emailAddress}</span>
          <UserButton afterSignOutUrl="/" />
        </div>
      </header>

      {/* Skills file upload */}
      <section className="mb-6 p-4 border rounded-xl bg-white">
        <label className="block text-sm font-medium mb-2">Upload Skills File (CSV / Excel)</label>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={handleUpload}
          className="block w-full text-sm file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-[#2D2D34] file:text-white" />
        {uploading && <p className="text-xs mt-2 text-gray-500">Processing file…</p>}
      </section>

      {/* Chat window */}
      <section className="mb-6 border rounded-xl p-4 h-64 overflow-y-auto bg-white">
        {messages.length === 0 && <p className="text-sm text-gray-400">Ask the agent to find emails for the uploaded skills.</p>}
        {messages.map((m, i) => (
          <div key={i} className={`mb-2 text-sm ${m.role === 'user' ? 'text-right' : 'text-left'}`}>
            <span className={`inline-block px-3 py-1 rounded-lg ${m.role === 'user' ? 'bg-[#2D2D34] text-white' : 'bg-gray-100'}`}>{m.content}</span>
          </div>
        ))}
      </section>

      <form onSubmit={sendMessage} className="flex gap-2 mb-6">
        <input value={input} onChange={e => setInput(e.target.value)}
          placeholder="Request emails, e.g. “Find contact emails for React developers at Acme”"
          className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2D2D34]" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#2D2D34] text-white text-sm">Send</button>
      </form>

      {/* Results */}
      {results.length > 0 && (
        <section className="border rounded-xl p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-medium">Results ({results.length})</h2>
            <button onClick={downloadExcel} className="px-3 py-1.5 rounded-lg bg-[#2D2D34] text-white text-sm">Download Excel</button>
          </div>
          <ul className="space-y-1 text-sm">
            {results.map((r, i) => (
              <li key={i} className="flex justify-between border-b py-1">
                <span>{r.email}</span>
                <span className="text-gray-500">{r.category ?? r.source ?? ''}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
