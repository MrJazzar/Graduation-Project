"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={(event) => { event.preventDefault(); setSent(true); }} className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold">Reset password</h1>
        {sent ? <div className="mt-5 rounded-lg bg-blue-50 p-4 text-sm text-medical">If this account exists, reset instructions will be sent. This demonstration does not send email.</div> : <><label className="mt-6 block text-sm font-bold">Email<input type="email" className="input mt-2" required /></label><button className="btn mt-5 w-full bg-medical text-white">Continue</button></>}
        <Link href="/login" className="mt-5 block text-center text-sm text-medical">Back to sign in</Link>
      </form>
    </main>
  );
}
