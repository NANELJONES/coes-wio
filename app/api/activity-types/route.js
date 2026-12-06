import { NextResponse } from "next/server";
import { fetchActivityTypes } from "../../../lib/hygraph";

export async function GET() {
  try {
    const items = await fetchActivityTypes({ schoolType: "coeswio" });
    return NextResponse.json({ success: true, data: items });
  } catch (error) {
    console.error("Error in /api/activity-types:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to fetch activity types" },
      { status: 500 }
    );
  }
}
