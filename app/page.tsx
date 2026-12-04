'use client';
import { useState } from 'react';

export default function Home() {
  const [mode, setMode] = useState<'find' | 'verify'>('find');
  
  // Finder State
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  // Verifier State
  const [verifyInput, setVerifyInput] = useState('');
  const [verifying, setVerifying] = useState(false);

  // --- Finder Functions ---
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

  // --- Verifier Functions ---
  async function handleVerify() {
    if (!verifyInput.trim()) return;
    setVerifying(true);
    setResults([]); // Clear old results
    
    // Split by comma or new line
    const emailList = verifyInput.split(/[\n,]+/).map(e => e.trim()).filter(Boolean);
    
    const res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emails: emailList }),
    });
    const data = await res.json();
    
    // Map verification results to the same format used by the Excel download
    if (data.results) {
      setResults(data.results.map((r: any) => ({
        email: r.email,
        category: `${r.status} - ${r.reason}`,
        source_url: 'Bulk Verification'
      })));
    }
    setVerifying(false);
  }

  // --- Export Function ---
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
    <div className="min-h-screen bg-white text-[#2D2D34] p-4 sm:p-6 max-w-4xl mx-auto flex flex-col gap-4 sm:gap-6">
      
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-gray-100">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold">Email Manager</h1>
          <span className="text-xs text-gray-500">Personal Workspace</span>
        </div>
        
        {/* Mode Toggle */}
        <div className="flex bg-gray-100 p-1 rounded-lg w-full sm:w-auto">
          <button onClick={() => setMode('find')} className={`flex-1 sm:px-4 py-1.5 text-sm font-medium rounded-md transition-all ${mode === 'find' ? 'bg-white shadow text-[#2D2D34]' : 'text-gray-500'}`}>AI Finder</button>
          <button onClick={() => setMode('verify')} className={`flex-1 sm:px-4 py-1.5 text-sm font-medium rounded-md transition-all ${mode === 'verify' ? 'bg-white shadow text-[#2D2D34]' : 'text-gray-500'}`}>Bulk Verifier</button>
        </div>
      </header>

      {/* --- FINDER MODE --- */}
      {mode === 'find' && (
        <>
          <section className="p-4 border border-gray-200 rounded-xl bg-white shadow-sm">
            <label className="block text-sm font-medium mb-2">Upload Skills File (CSV / Excel)</label>
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleUpload}
              className="block w-full text-sm file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-[#2D2D34] file:text-white cursor-pointer" />
            {uploading && <p className="text-xs mt-2 text-gray-500">Processing file…</p>}
          </section>

          <section className="border border-gray-200 rounded-xl p-4 h-64 sm:h-80 overflow-y-auto bg-gray-50/50">
            {messages.length === 0 && <p className="text-sm text-gray-400 text-center mt-10">Ask the agent to find emails, or upload a skills file above.</p>}
            {messages.map((m, i) => (
              <div key={i} className={`mb-3 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <span className={`inline-block px-3 py-2 rounded-xl text-sm max-w-[85%] break-words ${m.role === 'user' ? 'bg-[#2D2D34] text-white rounded-br-sm' : 'bg-white border border-gray-200 rounded-bl-sm'}`}>
                  {m.content}
                </span>
              </div>
            ))}
          </section>

          <form onSubmit={sendMessage} className="flex flex-col sm:flex-row gap-2">
            <input value={input} onChange={e => setInput(e.target.value)}
              placeholder="e.g. Find contact emails for React devs"
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2D2D34] focus:border-transparent" />
            <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#2D2D34] text-white text-sm font-medium hover:bg-opacity-90 transition-all">Send</button>
          </form>
        </>
      )}

      {/* --- VERIFIER MODE --- */}
      {mode === 'verify' && (
        <section className="p-4 border border-gray-200 rounded-xl bg-white shadow-sm flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Paste Emails to Verify</label>
            <p className="text-xs text-gray-500 mb-2">Separate by commas or new lines. Checks syntax and MX domain records.</p>
            <textarea 
              value={verifyInput}
              onChange={e => setVerifyInput(e.target.value)}
              placeholder="test@example.com&#10;hello@domain.com"
              className="w-full h-32 p-3 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-[#2D2D34] focus:border-transparent resize-none"
            />
          </div>
          <button 
            onClick={handleVerify} 
            disabled={verifying || !verifyInput.trim()}
            className="px-6 py-2.5 rounded-lg bg-[#2D2D34] text-white text-sm font-medium hover:bg-opacity-90 transition-all disabled:opacity-50"
          >
            {verifying ? 'Verifying...' : 'Verify Emails'}
          </button>
        </section>
      )}

      {/* --- RESULTS (Shared by both modes) --- */}
      {results.length > 0 && (
        <section className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
            <h2 className="font-medium text-sm sm:text-base">Results ({results.length})</h2>
            <button onClick={downloadExcel} className="w-full sm:w-auto px-4 py-2 rounded-lg bg-[#2D2D34] text-white text-sm">Download Excel</button>
          </div>
          <ul className="space-y-2 text-sm max-h-64 overflow-y-auto pr-2">
            {results.map((r, i) => (
              <li key={i} className="flex flex-col sm:flex-row justify-between border-b border-gray-100 pb-2 gap-1 sm:gap-0">
                <span className="font-medium break-all">{r.email}</span>
                <span className={`text-xs ${r.category?.includes('Valid') ? 'text-green-600' : r.category?.includes('Invalid') ? 'text-red-500' : 'text-gray-500'}`}>
                  {r.category ?? r.source_url ?? ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
  }
