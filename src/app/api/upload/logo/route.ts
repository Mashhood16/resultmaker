import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return NextResponse.json(
      { error: "Only school admins can upload a school logo." },
      { status: 403 }
    );
  }

  const blobToken =
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.BLOB_READ_WRITE_TOKEN_READ_WRITE_TOKEN;

  if (!blobToken) {
    return NextResponse.json(
      { error: "Vercel Blob Storage is not connected (missing BLOB_READ_WRITE_TOKEN)." },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload PNG, JPG, WebP, GIF, or SVG." },
        { status: 400 }
      );
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Logo image must be 2MB or smaller." },
        { status: 413 }
      );
    }

    const blob = await put(
      `school-logos/${session.user.id}-${Date.now()}.${ext}`,
      file,
      { access: "public", token: blobToken }
    );

    await prisma.school.update({
      where: { id: session.user.id },
      data: { logoUrl: blob.url },
    });

    return NextResponse.json({ url: blob.url });
  } catch (error) {
    console.error("Logo upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload logo to Vercel Storage." },
      { status: 500 }
    );
  }
}
