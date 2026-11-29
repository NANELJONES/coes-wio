import { NextResponse } from "next/server";
import { fetchActivityContents } from "../../../lib/hygraph";
import { isActivityGroup } from "../../../lib/activityGroups";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const first = Number(searchParams.get("first") || 12);
    const skip = Number(searchParams.get("skip") || 0);
    const schoolId = searchParams.get("schoolId") || "";
    const activityType = searchParams.get("activityType") || "";

    if (activityType && !isActivityGroup(activityType)) {
      return NextResponse.json(
        { success: false, message: "Invalid activity group" },
        { status: 400 }
      );
    }

    const { items, pageInfo } = await fetchActivityContents({
      first: Number.isFinite(first) && first > 0 ? Math.min(first, 50) : 12,
      skip: Number.isFinite(skip) && skip >= 0 ? skip : 0,
      schoolId,
      activityType,
    });

    return NextResponse.json({ success: true, data: items, pageInfo });
  } catch (error) {
    console.error("Error in /api/activities:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to fetch activities" },
      { status: 500 }
    );
  }
}
