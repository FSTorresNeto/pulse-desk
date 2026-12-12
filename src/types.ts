import { z } from "zod";

export const categories = [
  "Trabalho",
  "Projeto IA",
  "Pessoal",
  "Estudos",
] as const;

export const priorities = ["Alta", "Média", "Baixa"] as const;

export const taskSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  time: z.string().min(1),
  completed: z.boolean(),
  category: z.enum(categories),
  priority: z.enum(priorities),
});

export const noteSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  content: z.string(),
  category: z.enum(categories),
  pinned: z.boolean(),
  updatedAt: z.string(),
});

export const workspaceSchema = z.object({
  exportedAt: z.string().optional(),
  tasks: z.array(taskSchema),
  notes: z.array(noteSchema),
});

export type Category = (typeof categories)[number];
export type Priority = (typeof priorities)[number];
export type Task = z.infer<typeof taskSchema>;
export type Note = z.infer<typeof noteSchema>;
