import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { authorise } from "@/lib/auth/session";
import { ALLOWED_IMAGE_TYPES, IMAGE_CACHE_SECONDS, MAX_UPLOAD_BYTES } from "@/lib/media";

export const dynamic = "force-dynamic";

/**
 * Hands the browser a one-shot upload token so a photo goes straight to the
 * blob store. The file never passes through this function, which is the whole
 * point: a Server Action body is capped at 1MB by Next and 4.5MB by the
 * platform, so a single phone photo — let alone five — could not get through.
 *
 * The token is minted only for staff who may edit products, and it carries the
 * size and type limits with it, so a stolen URL cannot be used to upload
 * anything else.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Malformed upload request." }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const auth = await authorise("product:edit");
        if (!auth.ok) throw new Error(auth.error);
        return {
          allowedContentTypes: ALLOWED_IMAGE_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          cacheControlMaxAge: IMAGE_CACHE_SECONDS,
          tokenPayload: auth.user.id,
        };
      },
      // The browser tells us the URLs once every file is up, so there is
      // nothing to record here. Locally this callback is never called at all.
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
