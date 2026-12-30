import { NextRequest } from "next/server";
import { routeGet, routePatch, routeDelete } from "@/lib/api-handler";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ resource: string; id: string }> };
export async function GET(request: NextRequest, context: Context) { const { resource, id } = await context.params; return routeGet(request, [resource, id]); }
export async function PATCH(request: NextRequest, context: Context) { const { resource, id } = await context.params; return routePatch(request, [resource, id]); }
export async function DELETE(_request: NextRequest, context: Context) { const { resource, id } = await context.params; return routeDelete([resource, id]); }
