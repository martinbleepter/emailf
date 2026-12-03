import { SignIn } from '@clerk/nextjs';

export default function LoginPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-white p-4 sm:p-8">
      <div className="mb-6 sm:mb-8 text-center w-full max-w-md">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#2D2D34] mb-2">Email Finder</h1>
        <p className="text-sm sm:text-base text-gray-500">Sign in to discover and export verified emails.</p>
      </div>
      <div className="w-full flex justify-center">
        <SignIn routing="hash" />
      </div>
    </main>
  );
}
