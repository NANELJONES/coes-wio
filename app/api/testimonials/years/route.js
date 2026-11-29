import { NextResponse } from "next/server";
import { fetchTestimonialYears } from "../../../../lib/hygraph";

export async function GET() {
  try {
    const years = await fetchTestimonialYears("coeswio");
    return NextResponse.json({ success: true, data: years });
  } catch (error) {
    console.error("Error in /api/testimonials/years:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to fetch years" },
      { status: 500 }
    );
  }
}
