import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { createAdminUserInDb } from "@/lib/db/catalog-repository";

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: {
    name?: string;
    email?: string;
    password?: string;
    active?: boolean;
    fullAccess?: boolean;
    pageIds?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body.name || !body.email || !body.password) {
    return NextResponse.json(
      { error: "name, email, and password are required." },
      { status: 400 },
    );
  }

  const result = await createAdminUserInDb({
    name: body.name,
    email: body.email,
    password: body.password,
    active: body.active ?? true,
    fullAccess: body.fullAccess ?? false,
    pageIds: body.pageIds ?? [],
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ user: result.adminUser });
}