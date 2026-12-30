import { NextRequest } from "next/server";
import { routeGet, routePost } from "@/lib/api-handler";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ resource: string }> };
export async function GET(request: NextRequest, context: Context) { const { resource } = await context.params; return routeGet(request, [resource]); }
export async function POST(request: NextRequest, context: Context) { const { resource } = await context.params; return routePost(request, [resource]); }
