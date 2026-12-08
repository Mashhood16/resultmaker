import { NextRequest, NextResponse } from "next/server";
import { get, put } from "@vercel/blob";
import { v2 as cloudinary } from "cloudinary";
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

function findVercelBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }
  for (const [key, val] of Object.entries(process.env)) {
    if (val && /^BLOB.*READ_WRITE_TOKEN$/i.test(key)) {
      return val;
    }
  }
  return undefined;
}

export async function GET(req: NextRequest) {
  const pathname = req.nextUrl.searchParams.get("pathname");
  if (!pathname || !pathname.startsWith("school-logos/") || pathname.includes("..")) {
    return NextResponse.json({ error: "Invalid logo pathname." }, { status: 400 });
  }

  const storeId = process.env.BLOB_READ_WRITE_TOKEN_STORE_ID;
  const blobToken = findVercelBlobToken();

  try {
    const result = await get(pathname, {
      access: "private",
      ...(storeId ? { storeId } : {}),
      ...(blobToken ? { token: blobToken } : {}),
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json({ error: "Logo not found." }, { status: 404 });
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.blob.contentType || "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("Logo fetch error:", error);
    return NextResponse.json({ error: "Failed to load logo." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return NextResponse.json(
      { error: "Only school admins can upload a school logo." },
      { status: 403 }
    );
  }

  const storeId = process.env.BLOB_READ_WRITE_TOKEN_STORE_ID;
  const blobToken = findVercelBlobToken();
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  if (!storeId && !blobToken && !hasCloudinary) {
    return NextResponse.json(
      { error: "Vercel Blob Storage is not configured (missing BLOB_READ_WRITE_TOKEN_STORE_ID)." },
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

    let logoUrl: string;

    if (storeId) {
      const blob = await put(
        `school-logos/${session.user.id}-${Date.now()}.${ext}`,
        file,
        {
          access: "private",
          storeId,
          ...(blobToken ? { token: blobToken } : {}),
        }
      );
      logoUrl = `/api/upload/logo?pathname=${encodeURIComponent(blob.pathname)}`;
    } else if (blobToken) {
      const blob = await put(
        `school-logos/${session.user.id}-${Date.now()}.${ext}`,
        file,
        { access: "public", token: blobToken }
      );
      logoUrl = blob.url;
    } else {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
      const arrayBuffer = await file.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const dataUri = `data:${file.type};base64,${base64}`;
      const uploadRes = await cloudinary.uploader.upload(dataUri, {
        folder: "school_logos",
      });
      logoUrl = uploadRes.secure_url;
    }

    await prisma.school.update({
      where: { id: session.user.id },
      data: { logoUrl },
    });

    return NextResponse.json({ url: logoUrl });
  } catch (error) {
    console.error("Logo upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload logo image." },
      { status: 500 }
    );
  }
}
