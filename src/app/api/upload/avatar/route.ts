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
};

function findVercelBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }
  if (process.env.BLOB_READ_WRITE_TOKEN_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN_READ_WRITE_TOKEN;
  }
  for (const [key, val] of Object.entries(process.env)) {
    if (val && /^BLOB.*READ_WRITE_TOKEN$/i.test(key)) {
      return val;
    }
  }
  return undefined;
}

const avatarRateLimitMap = new Map<string, { count: number; resetAt: number }>()
function checkAvatarRateLimit(userId: string): boolean {
  const now = Date.now()
  const record = avatarRateLimitMap.get(userId)
  if (!record || record.resetAt <= now) {
    avatarRateLimitMap.set(userId, { count: 1, resetAt: now + 60 * 1000 })
    return true
  }
  if (record.count >= 10) return false
  record.count += 1
  return true
}

export async function GET(req: NextRequest) {
  const pathname = req.nextUrl.searchParams.get("pathname");
  if (!pathname || !pathname.startsWith("avatars/") || pathname.includes("..")) {
    return NextResponse.json({ error: "Invalid avatar pathname." }, { status: 400 });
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
      return NextResponse.json({ error: "Avatar not found." }, { status: 404 });
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.blob.contentType || "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("Avatar fetch error:", error);
    return NextResponse.json({ error: "Failed to load avatar." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "teacher" && session.user.role !== "school")) {
    return NextResponse.json(
      { error: "Only teachers and school admins can upload a profile picture." },
      { status: 403 }
    );
  }

  if (!checkAvatarRateLimit(session.user.id)) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please try again later.' }, { status: 429 })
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
        { error: "Unsupported file type. Please upload PNG, JPG, WebP, or GIF." },
        { status: 400 }
      );
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Profile picture must be 2MB or smaller." },
        { status: 413 }
      );
    }

    let avatarUrl: string;
    if (storeId) {
      const blob = await put(
        `avatars/${session.user.role}-${session.user.id}-${Date.now()}.${ext}`,
        file,
        {
          access: "private",
          storeId,
          ...(blobToken ? { token: blobToken } : {}),
        }
      );
      avatarUrl = `/api/upload/avatar?pathname=${encodeURIComponent(blob.pathname)}`;
    } else if (blobToken) {
      const blob = await put(
        `avatars/${session.user.role}-${session.user.id}-${Date.now()}.${ext}`,
        file,
        { access: "public", token: blobToken }
      );
      avatarUrl = blob.url;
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
        folder: "cendroclass_avatars",
      });
      avatarUrl = uploadRes.secure_url;
    }

    if (session.user.role === "teacher") {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { avatarUrl },
      });
    } else {
      await prisma.school.update({
        where: { id: session.user.id },
        data: { logoUrl: avatarUrl },
      });
    }

    return NextResponse.json({ url: avatarUrl });
  } catch (error) {
    console.error("Avatar upload error:", error);
    return NextResponse.json({ error: "Failed to upload profile picture." }, { status: 500 });
  }
}
