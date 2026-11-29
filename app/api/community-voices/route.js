import { NextResponse } from "next/server";
import { fetchCommunityVoices } from "../../../lib/hygraph";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const first = Number(searchParams.get("first") || 10);
    const skip = Number(searchParams.get("skip") || 0);
    const pageSize = Number.isFinite(first) && first > 0 ? Math.min(first, 50) : 10;
    const pageOffset = Number.isFinite(skip) && skip >= 0 ? skip : 0;

    const { items, pageInfo } = await fetchCommunityVoices({
      schoolType: "coeswio",
      first: pageSize,
      skip: pageOffset,
    });

    return NextResponse.json({ success: true, data: items, pageInfo });
  } catch (error) {
    console.error("Error in /api/community-voices:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to fetch community voices" },
      { status: 500 }
    );
  }
}
