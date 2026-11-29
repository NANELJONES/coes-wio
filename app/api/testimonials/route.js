import { NextResponse } from "next/server";
import { fetchTestimonials } from "../../../lib/hygraph";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year");
    const first = Number(searchParams.get("first") || searchParams.get("limit") || 12);
    const skip = Number(searchParams.get("skip") || 0);

    if (!year) {
      return NextResponse.json(
        { success: false, message: "year query param is required" },
        { status: 400 }
      );
    }

    const pageSize = Number.isFinite(first) && first > 0 ? Math.min(first, 100) : 12;
    const pageOffset = Number.isFinite(skip) && skip >= 0 ? skip : 0;
    const { testimonials, hasNextPage, pageInfo } = await fetchTestimonials({
      schoolType: "coeswio",
      first: pageSize,
      skip: pageOffset,
      year,
    });

    return NextResponse.json({
      success: true,
      schoolType: "coeswio",
      first: pageSize,
      skip: pageOffset,
      hasNextPage,
      count: testimonials.length,
      data: testimonials,
      pageInfo,
    });
  } catch (error) {
    console.error("Error in /api/testimonials:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to fetch testimonials from Hygraph",
      },
      { status: 500 }
    );
  }
}
