import { Navigate, Outlet } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export function ProtectedRoute() {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <main className="flex h-screen w-screen items-center justify-center">
                <Loader2 className="size-7 animate-spin text-muted-foreground" />
            </main>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}
