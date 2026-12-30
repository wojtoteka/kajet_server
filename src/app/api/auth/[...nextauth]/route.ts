import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { error } from "@/lib/api";
import { handlers } from "@/lib/auth";
import { handledByAuth } from "@/lib/auth-routes";
import { returnWithoutCode } from "@/lib/google-return";
import { apiWords } from "@/lib/language";

async function missing(): Promise<Response> {
  return error("no-route", (await apiWords()).apiUnknownAddress, 404);
}

export async function GET(request: NextRequest) {
  const back = returnWithoutCode(request.url);
  if (back) redirect(back);
  if (!handledByAuth(request.method, request.url)) return missing();
  return handlers.GET(request);
}

export async function POST(request: NextRequest) {
  if (!handledByAuth(request.method, request.url)) return missing();
  return handlers.POST(request);
}
