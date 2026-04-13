import type { z } from "zod";

export interface ToolContext {
  baseDir: string;
}

export interface ToolDescriptor<TSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  inputDescription: string;
  schema: TSchema;
  execute(args: z.output<TSchema>): Promise<unknown>;
}

export type AnyToolDescriptor = ToolDescriptor<z.ZodTypeAny>;
