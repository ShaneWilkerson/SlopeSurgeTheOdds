"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import Navbar from "@/components/Navbar";

const ICE = "#BAE6FD";
const ICE_50 = "rgba(186, 230, 253, 0.5)";
const ICE_10 = "rgba(186, 230, 253, 0.1)";
const ICE_25 = "rgba(186, 230, 253, 0.25)";
const PAGE_BG = "#0f2a35";
const CARD_BG = "#0a1a22";
const ERROR = "#E24B4A";

function Logo() {
  return (
    <span style={{ fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1 }}>
      <span style={{ color: ICE }}>Slope</span>
      <span style={{ color: ICE, opacity: 0.45 }}>Surge</span>
    </span>
  );
}

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error } = await getSupabase().auth.signUp({ email, password });

    if (error) {
      if (error.message.toLowerCase().includes("already")) {
        setError("An account with this email already exists.");
      } else if (error.message.toLowerCase().includes("password")) {
        setError("Password must be at least 6 characters.");
      } else {
        setError(error.message);
      }
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/welcome");
    } else {
      setCheckEmail(true);
      setLoading(false);
    }
  }

  return (
    <main
      style={{ backgroundColor: PAGE_BG, minHeight: "100vh" }}
      className="flex flex-col"
    >
      <Navbar />

      {/* FORM */}
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${ICE_10}`,
            borderRadius: "16px",
            width: "100%",
            maxWidth: "420px",
          }}
          className="p-8 md:p-10"
        >
          {checkEmail ? (
            <div className="text-center">
              <div className="text-4xl mb-4">📬</div>
              <h2 className="text-xl font-bold mb-2" style={{ color: ICE }}>Check your email</h2>
              <p className="text-sm" style={{ color: ICE_50 }}>
                We sent a confirmation link to <strong style={{ color: ICE }}>{email}</strong>. Click it to activate your account.
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-black mb-1 tracking-tight" style={{ color: ICE }}>
                Create your account
              </h1>
              <p className="text-sm mb-8" style={{ color: ICE_50 }}>
                Join the waitlist or get early access.
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-wide uppercase" style={{ color: ICE_50 }}>
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    style={{
                      backgroundColor: PAGE_BG,
                      border: `1px solid ${error ? ERROR : ICE_10}`,
                      color: ICE,
                      borderRadius: "8px",
                      outline: "none",
                    }}
                    className="px-4 py-3 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-wide uppercase" style={{ color: ICE_50 }}>
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    style={{
                      backgroundColor: PAGE_BG,
                      border: `1px solid ${error ? ERROR : ICE_10}`,
                      color: ICE,
                      borderRadius: "8px",
                      outline: "none",
                    }}
                    className="px-4 py-3 text-sm"
                  />
                </div>

                {error && (
                  <p className="text-sm font-medium" style={{ color: ERROR }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    backgroundColor: ICE,
                    color: CARD_BG,
                    borderRadius: "8px",
                    opacity: loading ? 0.7 : 1,
                    cursor: loading ? "not-allowed" : "pointer",
                  }}
                  className="py-3 font-bold text-sm mt-2 transition-opacity hover:opacity-85"
                >
                  {loading ? "Creating account..." : "Create Account"}
                </button>
              </form>

              <p className="text-center text-sm mt-6" style={{ color: ICE_50 }}>
                Already have an account?{" "}
                <Link href="/login" style={{ color: ICE }} className="font-semibold hover:opacity-75">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
