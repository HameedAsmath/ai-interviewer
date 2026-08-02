import z from "zod";

export const PreInterviewBody = z.object({
    github: z.string()
})

export const SignupBody = z.object({
    email: z.string().email(),
    password: z.string().min(8),
})

export const LoginBody = z.object({
    email: z.string().email(),
    password: z.string(),
})