import { NextResponse } from "next/server";
import { fetchSchoolGallery } from "../../../lib/hygraph";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    const first = Number(searchParams.get("first") || 12);
    const skip = Number(searchParams.get("skip") || 0);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "id query param is required" },
        { status: 400 }
      );
    }

    const { items, pageInfo, total } = await fetchSchoolGallery(
      id,
      Number.isFinite(first) && first > 0 ? Math.min(first, 48) : 12,
      Number.isFinite(skip) && skip >= 0 ? skip : 0
    );

    return NextResponse.json({ success: true, data: items, pageInfo, total });
  } catch (error) {
    console.error("Error in /api/school-gallery:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to fetch gallery" },
      { status: 500 }
    );
  }
}
