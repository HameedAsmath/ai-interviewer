import "styles/globals.css"
import { Form } from "./components/Form";
import { useEffect } from "react";
import { Interview } from "./components/Interview";
import { Result } from "./components/Result";
import { Login } from "./components/Login";
import { Signup } from "./components/Signup";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Toaster } from "sonner";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router";
import { AuthProvider } from "@/lib/AuthContext";
import { registerNavigate } from "@/lib/api";

function NavigateRegistrar() {
  const navigate = useNavigate();

  useEffect(() => {
    registerNavigate((path) => navigate(path));
  }, [navigate]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NavigateRegistrar />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Form />} />
            <Route path="/interview/:interviewId" element={<Interview />} />
            <Route path="/result/:interviewId" element={<Result />} />
          </Route>
        </Routes>
        <Toaster position="bottom-left" />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
