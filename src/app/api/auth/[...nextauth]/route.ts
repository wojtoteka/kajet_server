import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { handlers } from "@/lib/auth";
import { returnWithoutCode } from "@/lib/google-return";

export async function GET(request: NextRequest) {
  const back = returnWithoutCode(request.url);
  if (back) redirect(back);
  return handlers.GET(request);
}

export const { POST } = handlers;
