import { SignIn } from '@clerk/nextjs';

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md p-8 rounded-2xl border border-gray-100 shadow-sm">
        <h1 className="text-2xl font-semibold text-[#2D2D34] mb-2">Email Finder</h1>
        <p className="text-sm text-gray-500 mb-6">Sign in to discover and export verified emails.</p>
        <SignIn routing="hash" />
      </div>
    </main>
  );
}
