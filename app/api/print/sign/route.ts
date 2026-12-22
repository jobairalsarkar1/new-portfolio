import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/isAdmin";
import { FOLDER, cld } from "@/lib/printBox";

// The browser uploads straight to Cloudinary, so files never pass through
// Vercel (whose request limit is 4.5 MB). This signs that upload as private.
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = {
    folder: FOLDER,
    timestamp: Math.floor(Date.now() / 1000),
    type: "private",
    use_filename: "true",
    unique_filename: "true",
  };
  const signature = cld.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET as string);

  return NextResponse.json({
    url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/auto/upload`,
    fields: { ...params, api_key: process.env.CLOUDINARY_API_KEY, signature },
  });
}
