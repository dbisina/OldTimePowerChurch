import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, LogIn, Shield, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AdminLoginPage() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [hasExistingAdmin, setHasExistingAdmin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const checkAdminExists = async () => {
      try {
        const response = await fetch("/api/auth/setup");
        const data = await response.json();
        if (data.needsSetup) {
          setHasExistingAdmin(false);
          setIsRegisterMode(true);
        }
      } catch {
        // Stay on the sign-in form if the server cannot be reached.
      }
    };
    checkAdminExists();

    const token = localStorage.getItem("adminToken");
    if (token) {
      setLocation("/dashboard");
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem("adminToken", data.token);
        localStorage.setItem("adminUser", JSON.stringify(data.user));
        toast({ title: "Welcome back", description: "Signed in successfully." });
        setLocation("/dashboard");
      } else {
        toast({ title: "Access denied", description: data.error || "Invalid credentials.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Login failed. Please try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, role: "admin" }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem("adminToken", data.token);
        localStorage.setItem("adminUser", JSON.stringify(data.user));
        toast({ title: "Account created", description: "Admin account created successfully!" });
        setLocation("/dashboard");
      } else {
        toast({ title: "Error", description: data.error || "Registration failed.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Registration failed. Please try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-svh relative flex items-center justify-center overflow-hidden bg-[#050505] px-3 xs:px-4 py-10 xs:py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        className="relative z-10 w-full max-w-[320px] xs:max-w-sm sm:max-w-md"
      >
        {/* Logo / brand */}
        <div className="text-center mb-8 xs:mb-10">
          <div className="flex justify-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-md">
              <Shield className="h-5 w-5 text-white/80" />
            </div>
          </div>
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="text-[10px] xs:text-xs font-semibold tracking-[0.2em] uppercase text-white/50">
              Old Time Power Church
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.h1
              key={isRegisterMode ? "register" : "login"}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              className="font-sans font-medium text-white tracking-tight text-xl xs:text-2xl"
            >
              {isRegisterMode ? "Create Account" : "Admin Portal"}
            </motion.h1>
          </AnimatePresence>
          <p className="text-white/40 text-xs xs:text-sm mt-2">
            {isRegisterMode
              ? "Set up your admin credentials"
              : "Sign in to manage the church website"}
          </p>
        </div>

        {/* Card */}
        <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/[0.02] backdrop-blur-xl">
          <div className="relative px-5 xs:px-6 sm:px-8 py-6 xs:py-8">
            {/* First-time setup banner */}
            <AnimatePresence>
              {!hasExistingAdmin && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: "auto", marginBottom: 20 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-3 rounded-lg border border-white/10 bg-white/5">
                    <p className="text-xs text-white/70 leading-relaxed">
                      <strong className="text-white">First-time setup.</strong>{" "}
                      No admin account exists yet. Create one to get started.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={isRegisterMode ? handleRegister : handleLogin} className="space-y-4 xs:space-y-5">
              <AnimatePresence>
                {isRegisterMode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden space-y-1.5"
                  >
                    <label htmlFor="username" className="block text-xs font-medium text-white/50 uppercase tracking-widest">
                      Username
                    </label>
                    <Input
                      id="username"
                      type="text"
                      placeholder="admin"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={isLoading}
                      required={isRegisterMode}
                      className="bg-black/20 border-white/10 text-white placeholder:text-white/20
                        focus:border-white/30 focus:bg-white/5
                        h-10 rounded-md text-sm transition-all duration-300"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-medium text-white/50 uppercase tracking-widest">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@yourchurch.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  data-testid="input-admin-email"
                  required
                  className="bg-black/20 border-white/10 text-white placeholder:text-white/20
                    focus:border-white/30 focus:bg-white/5
                    h-10 rounded-lg text-sm transition-all duration-300"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-medium text-white/50 uppercase tracking-widest">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    data-testid="input-admin-password"
                    required
                    minLength={6}
                    className="bg-black/20 border-white/10 text-white placeholder:text-white/20
                      focus:border-white/30 focus:bg-white/5
                      h-10 rounded-md text-sm pr-10 transition-all duration-300"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2
                      text-white/30 hover:text-white/60 transition-colors duration-200"
                    tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword
                      ? <EyeOff className="h-4 w-4" />
                      : <Eye className="h-4 w-4" />
                    }
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  data-testid="button-admin-login"
                  className="w-full bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6]
                    h-10 rounded-md font-medium text-sm
                    transition-all duration-700 hover:scale-[1.02] active:scale-[0.98]
                    disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {isRegisterMode ? "Creating account..." : "Signing in..."}
                    </>
                  ) : (
                    <>
                      {isRegisterMode ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                      {isRegisterMode ? "Create Admin Account" : "Sign In"}
                    </>
                  )}
                </button>
              </div>
            </form>

            {hasExistingAdmin && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(!isRegisterMode)}
                  className="text-xs text-white/40 hover:text-white/80
                    transition-colors duration-200"
                >
                  {isRegisterMode
                    ? "Already have an account? Sign in"
                    : "Need to create an account? Register"}
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-white/20 text-[10px] mt-6">
          Secure admin access. Authorized personnel only.
        </p>
      </motion.div>
    </main>
  );
}
