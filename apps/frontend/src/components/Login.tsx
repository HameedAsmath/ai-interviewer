import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useAuth } from "@/lib/AuthContext";
import { Loader2, LogIn } from "lucide-react";

export function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    async function onSubmit() {
        if (!email.trim() || !password) {
            toast("Please enter your email and password");
            return;
        }

        setLoading(true);
        try {
            await login(email.trim(), password);
            navigate("/");
        } catch {
            toast("Invalid email or password");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex h-screen w-screen items-center justify-center overflow-hidden px-6">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-xl">Log in</CardTitle>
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
                                onKeyDown={(e) => e.key === "Enter" && !loading && onSubmit()}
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
                                onKeyDown={(e) => e.key === "Enter" && !loading && onSubmit()}
                                disabled={loading}
                            />
                        </div>
                        <Button disabled={loading} onClick={onSubmit} className="mt-2 gap-2">
                            {loading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <LogIn className="size-4" />
                            )}
                            Log in
                        </Button>
                        <p className="text-center text-sm text-muted-foreground">
                            No account?{" "}
                            <Link to="/signup" className="text-primary underline-offset-4 hover:underline">
                                Sign up
                            </Link>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
