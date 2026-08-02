import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { toast } from "sonner";
import axios from "axios";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useAuth } from "@/lib/AuthContext";
import { Loader2, UserPlus } from "lucide-react";

export function Signup() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { signup } = useAuth();
    const navigate = useNavigate();

    async function onSubmit() {
        if (!email.trim() || !password) {
            toast("Please enter your email and password");
            return;
        }
        if (password.length < 8) {
            toast("Password must be at least 8 characters");
            return;
        }
        if (password !== confirmPassword) {
            toast("Passwords don't match");
            return;
        }

        setLoading(true);
        try {
            await signup(email.trim(), password);
            navigate("/");
        } catch (e) {
            if (axios.isAxiosError(e) && e.response?.status === 409) {
                toast("An account with this email already exists");
            } else {
                toast("Something went wrong creating your account. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex h-screen w-screen items-center justify-center overflow-hidden px-6">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-xl">Create an account</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                autoFocus
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={loading}
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="confirm-password">Confirm password</Label>
                            <Input
                                id="confirm-password"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && !loading && onSubmit()}
                                disabled={loading}
                            />
                        </div>
                        <Button disabled={loading} onClick={onSubmit} className="mt-2 gap-2">
                            {loading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <UserPlus className="size-4" />
                            )}
                            Sign up
                        </Button>
                        <p className="text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link to="/login" className="text-primary underline-offset-4 hover:underline">
                                Log in
                            </Link>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
