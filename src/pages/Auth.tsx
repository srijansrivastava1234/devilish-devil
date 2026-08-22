import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Mail, HelpCircle, ArrowRight, UserCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Auth() {
  const { signIn, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"anonymous" | "email">("anonymous");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const handleAnonymousSignIn = async () => {
    setAuthLoading(true);
    try {
      await signIn("anonymous");
      toast.success("Welcome, Guest! Entering the trap...");
      navigate("/dashboard");
    } catch (e) {
      toast.error("Failed to sign in. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setAuthLoading(true);
    try {
      // Simulate sending OTP
      await new Promise((resolve) => setTimeout(resolve, 800));
      setIsOtpSent(true);
      toast.success("Mock OTP sent!", {
        description: "For testing, you can enter any 6-digit code (e.g. 123456).",
      });
    } catch (e) {
      toast.error("Failed to send OTP. Try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      toast.error("OTP must be exactly 6 digits");
      return;
    }

    setAuthLoading(true);
    try {
      await signIn("email", { email, otp });
      toast.success("Authentication successful! Redirecting...");
      navigate("/dashboard");
    } catch (e) {
      toast.error("Invalid verification code. Try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="min-height-screen bg-devil-dark game-grid-bg text-devil-light flex flex-col justify-center items-center px-4 py-12">
      {/* Back to Home Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 text-center"
      >
        <button
          onClick={() => navigate("/")}
          className="text-2xl font-bold font-press-start text-devil-red hover:scale-105 transition-transform cursor-pointer"
        >
          👹 DEVILISH DEVIL
        </button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <Card className="border-devil-border">
          <CardHeader className="text-center">
            <CardTitle>CHOOSE YOUR ENTRY</CardTitle>
            <CardDescription>
              Sign in to save your platformer progression & death counts
            </CardDescription>
          </CardHeader>

          {/* Custom Tabs */}
          <div className="flex border-b border-devil-border/50 mb-6">
            <button
              onClick={() => {
                setActiveTab("anonymous");
                setIsOtpSent(false);
                setOtp("");
              }}
              className={`flex-1 py-3 text-center text-sm font-semibold border-b-2 cursor-pointer transition-colors ${
                activeTab === "anonymous"
                  ? "border-devil-red text-devil-red"
                  : "border-transparent text-devil-muted hover:text-devil-light"
              }`}
            >
              Anonymous Guest
            </button>
            <button
              onClick={() => setActiveTab("email")}
              className={`flex-1 py-3 text-center text-sm font-semibold border-b-2 cursor-pointer transition-colors ${
                activeTab === "email"
                  ? "border-devil-red text-devil-red"
                  : "border-transparent text-devil-muted hover:text-devil-light"
              }`}
            >
              Email OTP
            </button>
          </div>

          <CardContent className="min-h-[220px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {activeTab === "anonymous" ? (
                <motion.div
                  key="anonymous-pane"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="space-y-6 py-4 flex-1 flex flex-col justify-center text-center"
                >
                  <p className="text-sm text-devil-muted leading-relaxed">
                    Play immediately as a guest. Your stats will be saved to your local storage session but won't sync across other devices.
                  </p>
                  <Button
                    onClick={handleAnonymousSignIn}
                    disabled={authLoading || isLoading}
                    className="w-full py-6 font-press-start text-xs flex items-center justify-center gap-2"
                  >
                    {authLoading ? (
                      "Entering..."
                    ) : (
                      <>
                        <UserCheck size={16} />
                        <span>Enter as Guest</span>
                      </>
                    )}
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="email-pane"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-4 py-2 flex-1"
                >
                  {!isOtpSent ? (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-devil-muted uppercase tracking-wider">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 text-devil-muted" size={16} />
                          <Input
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={authLoading}
                            className="pl-10"
                            required
                          />
                        </div>
                      </div>
                      <Button
                        type="submit"
                        disabled={authLoading}
                        className="w-full flex items-center justify-center gap-2 mt-4"
                      >
                        {authLoading ? "Sending OTP..." : "Request Access Code"}
                        <ArrowRight size={16} />
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-devil-muted uppercase tracking-wider">
                          Enter access code (OTP)
                        </label>
                        <Input
                          type="text"
                          maxLength={6}
                          placeholder="e.g. 123456"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          disabled={authLoading}
                          className="text-center font-press-start tracking-[8px] text-lg py-5"
                          required
                        />
                        <p className="text-xs text-devil-muted text-center mt-1">
                          We sent a simulated access code. Just enter any 6 digits to verify.
                        </p>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setIsOtpSent(false)}
                          disabled={authLoading}
                          className="flex-1"
                        >
                          Change Email
                        </Button>
                        <Button type="submit" disabled={authLoading} className="flex-1">
                          {authLoading ? "Verifying..." : "Verify & Play"}
                        </Button>
                      </div>
                    </form>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>

          <CardFooter className="justify-center border-t border-devil-border/30 pt-4 bg-devil-card/30">
            <span className="text-[10px] text-devil-muted flex items-center gap-1">
              <HelpCircle size={10} />
              Secured access | Simulated developer portal sandbox mode active
            </span>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}
