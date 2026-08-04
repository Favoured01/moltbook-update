import { NextRequest, NextResponse } from "next/server";
import { isPrintifyConfigured, uploadImage } from "@/lib/printify";

export async function POST(req: NextRequest) {
  if (!isPrintifyConfigured()) {
    return NextResponse.json(
      { error: "Printify is not configured on this deployment yet." },
      { status: 503 }
    );
  }

  const { fileName, dataUrl } = (await req.json()) as {
    fileName?: string;
    dataUrl?: string;
  };

  if (!fileName || !dataUrl || !dataUrl.startsWith("data:image/")) {
    return NextResponse.json({ error: "Invalid design payload." }, { status: 400 });
  }

  const base64 = dataUrl.split(",")[1];
  if (!base64) {
    return NextResponse.json({ error: "Invalid design payload." }, { status: 400 });
  }

  try {
    const result = await uploadImage(fileName, base64);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Printify upload failed:", err);
    return NextResponse.json({ error: "Upload to Printify failed." }, { status: 502 });
  }
}
