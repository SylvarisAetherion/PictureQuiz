import { z } from "zod";
import { IMAGE_PATH_REGEX } from "@/lib/utils";

export const questionSchema = z.object({
  answer: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đáp án.")
    .max(200, "Đáp án tối đa 200 ký tự."),
  image_paths: z
    .array(z.string().regex(IMAGE_PATH_REGEX, "Ảnh không hợp lệ."))
    .min(1, "Vui lòng chọn ít nhất 1 ảnh cho câu hỏi."),
  difficulty: z.enum(["easy", "medium", "hard"]),
  sort_order: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 0), {
      message: "Thứ tự phải là số nguyên không âm.",
    }),
  tags: z
    .string()
    .transform((v) =>
      Array.from(
        new Set(
          v
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
            .map((t) => t.slice(0, 30)),
        ),
      ).slice(0, 10),
    ),
  is_active: z.boolean(),
});

export type QuestionInput = z.infer<typeof questionSchema>;
