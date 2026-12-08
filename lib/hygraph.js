import "server-only";

import { activityGroupLabel } from "./activityGroups";

const GET_GALLERY_ENTRIES = `
  query GetGalleryEntries($first: Int!, $skip: Int!) {
    coeswiogalleriesConnection(first: $first, skip: $skip) {
      edges {
        node {
          title
          description
          gallery {
            url
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`;

const GET_PARTNERS = `
  query GetPartners($first: Int!) {
    partnersConnection(first: $first) {
      edges {
        node {
          partnerName
          partnerLogo {
            url
          }
        }
      }
    }
  }
`;

const GET_SCHOOL_PARTNERS = `
  query GetSchoolPartners($first: Int!) {
    schoolPartnersConnection(first: $first) {
      edges {
        node {
          schoolName
          logo {
            url
          }
        }
      }
    }
  }
`;

const GET_TESTIMONIALS = `
  query GetTestimonials($schoolType: SchoolType!, $first: Int!, $skip: Int!, $year: String!, $yearInt: Int!) {
    testimonialsConnection(
      first: $first
      skip: $skip
      orderBy: createdAt_DESC
      where: {
        schoolType: $schoolType
        OR: [{ schoolYear: $year }, { school: { schoolYear: $yearInt } }]
      }
    ) {
      edges {
        node {
          id
          title
          interest
          testimonial
          schoolType
          schoolYear
          image {
            url
            mimeType
          }
          school {
            id
            schoolYear
            schoolName
            slug
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`;

const GET_TESTIMONIAL_YEARS = `
  query GetTestimonialYears($schoolType: SchoolType!, $first: Int!, $skip: Int!) {
    testimonialsConnection(first: $first, skip: $skip, where: { schoolType: $schoolType }) {
      edges {
        node {
          schoolYear
          school {
            schoolYear
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`;

const GET_COMMUNITY_VOICES = `
  query GetCommunityVoices($schoolType: SchoolType!, $first: Int!, $skip: Int!) {
    communityVoicesConnection(
      first: $first
      skip: $skip
      orderBy: createdAt_DESC
      where: { schoolType: $schoolType }
    ) {
      edges {
        node {
          id
          voice {
            url
            mimeType
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`;

const GET_SCHOOL_GALLERY = `
  query GetSchoolGallery($id: ID!) {
    school(where: { id: $id }) {
      id
      schoolType
      gallery {
        url
        mimeType
        fileName
      }
    }
  }
`;

const IMAGE_EXT = /\.(avif|bmp|gif|heic|heif|jpeg|jpg|png|svg|webp)(\?.*)?$/i;
const VIDEO_EXT = /\.(m4v|mov|mp4|ogg|ogv|webm)(\?.*)?$/i;

export function isVideoUrl(url = "") {
  return VIDEO_EXT.test(url);
}
export function isSupportedMediaUrl(url = "") {
  if (!url) return false;
  if (isVideoUrl(url) || IMAGE_EXT.test(url)) return true;

  // GraphCMS/Graphassets URLs may not expose file extensions.
  return url.includes("graphassets.com");
}

export async function hygraphRequest(query, variables = {}) {
  const endpoint =
    process.env.GRAPHCMS_ENDPOINT || process.env.NEXT_PUBLIC_GRAPHCMS_ENDPOINT;
  const token = process.env.API_TOKEN || process.env.NEXT_PUBLIC_API_TOKEN;

  if (!endpoint) {
    throw new Error("Missing GRAPHCMS_ENDPOINT");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  const payload = await response.json();

  if (!response.ok || payload.errors) {
    throw new Error(payload.errors?.[0]?.message || "Hygraph request failed");
  }

  return payload.data;
}

export async function fetchGalleryEntries({ first = 1, skip = 0 } = {}) {
  const data = await hygraphRequest(GET_GALLERY_ENTRIES, { first, skip });
  const connection = data?.coeswiogalleriesConnection;
  const edges = connection?.edges ?? [];

  const entries = edges.map((edge) => {
    const node = edge?.node ?? {};
    const gallery = Array.isArray(node.gallery) ? node.gallery : [];

    return {
      title: node.title || "Untitled Album",
      description: node.description || "",
      media: gallery
        .map((item) => item?.url)
        .filter((url) => isSupportedMediaUrl(url)),
    };
  });

  return {
    entries,
    hasNextPage: Boolean(connection?.pageInfo?.hasNextPage),
  };
}

export async function fetchPartners({ first = 100 } = {}) {
  const data = await hygraphRequest(GET_PARTNERS, { first });
  const edges = data?.partnersConnection?.edges ?? [];

  return edges.map((edge) => edge?.node).filter(Boolean);
}

export async function fetchSchoolPartners({ first = 100 } = {}) {
  const data = await hygraphRequest(GET_SCHOOL_PARTNERS, { first });
  const edges = data?.schoolPartnersConnection?.edges ?? [];

  return edges.map((edge) => edge?.node).filter(Boolean);
}

const SITE_SCHOOL_TYPE = "coeswio";

function mapMedia(asset) {
  if (!asset?.url) return null;
  return {
    url: asset.url,
    mimeType: asset.mimeType || "",
    fileName: asset.fileName || "",
  };
}

function assertSchoolId(schoolId) {
  if (!schoolId) return "";
  if (!/^[A-Za-z0-9]+$/.test(schoolId)) {
    throw new Error("Invalid school id");
  }
  return schoolId;
}

function assertActivityTypeId(activityTypeId) {
  if (!activityTypeId) return "";
  if (!/^[A-Za-z0-9_-]+$/.test(activityTypeId)) {
    throw new Error("Invalid activity type id");
  }
  return activityTypeId;
}

function activityTypesQuery(schoolType = SITE_SCHOOL_TYPE) {
  return `
    query GetActivityTypes {
      activityTypesConnection(
        first: 100
        orderBy: activityName_ASC
        where: { schoolType_contains_some: [${schoolType}] }
      ) {
        edges {
          node {
            id
            activityName
            description
            detailedDescription { raw }
            gallery { url mimeType fileName }
            link
            schoolType
          }
        }
      }
    }
  `;
}

function activityContentsQuery({ schoolId, activityTypeId }) {
  // Site ownership comes from Activity Type.schoolType, not school.schoolType.
  // The school relation on activity content is display metadata only.
  const where = [
    `activityType_some: { schoolType_contains_some: [${SITE_SCHOOL_TYPE}] }`,
  ];

  const id = schoolId ? assertSchoolId(schoolId) : "";
  if (id) {
    where.push(`school: { id: "${id}" }`);
  }

  const typeId = activityTypeId ? assertActivityTypeId(activityTypeId) : "";
  if (typeId) {
    where.push(`activityType_some: { id: "${typeId}" }`);
  }

  return `
    query GetActivityContents($first: Int!, $skip: Int!) {
      activityContentsConnection(
        first: $first
        skip: $skip
        orderBy: createdAt_DESC
        where: { ${where.join(", ")} }
      ) {
        edges {
          node {
            id
            activityType {
              id
              activityName
              schoolType
            }
            gallery { url mimeType fileName }
            school { id slug schoolName schoolYear }
          }
        }
        pageInfo { hasNextPage }
      }
    }
  `;
}

function mapActivityType(node) {
  if (!node?.id) return null;
  const links = Array.isArray(node.link)
    ? node.link.filter((item) => typeof item === "string" && item.trim())
    : typeof node.link === "string" && node.link.trim()
      ? [node.link.trim()]
      : [];
  return {
    id: node.id,
    activityName: node.activityName || "",
    description: node.description || "",
    detailedDescription: node.detailedDescription?.raw || null,
    gallery: (node.gallery || []).map(mapMedia).filter(Boolean),
    link: links,
    schoolType: Array.isArray(node.schoolType) ? node.schoolType : [],
  };
}

function mapActivity(node) {
  const types = (Array.isArray(node.activityType) ? node.activityType : [])
    .map(mapActivityType)
    .filter(Boolean);
  const names = types.map((type) => type.activityName).filter(Boolean);
  const primaryName = names[0] || "";

  return {
    id: node.id,
    activityType: primaryName,
    activityTypes: names,
    activityLabel: activityGroupLabel(primaryName),
    activityTypeIds: types.map((type) => type.id),
    gallery: (node.gallery || []).map(mapMedia).filter(Boolean),
    schoolId: node.school?.id || "",
    schoolSlug: node.school?.slug || "",
    schoolName: node.school?.schoolName || "",
    schoolYear: node.school?.schoolYear ?? null,
  };
}

export async function fetchTestimonials({
  schoolType = SITE_SCHOOL_TYPE,
  first = 12,
  skip = 0,
  year,
} = {}) {
  const yearStr = String(year ?? "").trim();
  const yearInt = parseInt(yearStr, 10);
  const data = await hygraphRequest(GET_TESTIMONIALS, {
    schoolType,
    first,
    skip,
    year: yearStr,
    yearInt: Number.isFinite(yearInt) ? yearInt : 0,
  });
  const connection = data?.testimonialsConnection;
  const edges = connection?.edges ?? [];
  const hasNextPage = Boolean(connection?.pageInfo?.hasNextPage);

  const testimonials = edges.map((edge) => {
    const node = edge?.node ?? {};
    const mimeType = node.image?.mimeType || "";
    const imageUrl = node.image?.url || "";
    const yearFromSchool = node.school?.schoolYear;
    const schoolYear =
      yearFromSchool != null && yearFromSchool !== ""
        ? String(yearFromSchool)
        : node.schoolYear
          ? String(node.schoolYear).trim()
          : null;

    return {
      id: node.id,
      title: node.title || "",
      interest: node.interest || "",
      testimonial: node.testimonial || "",
      schoolType: node.schoolType || schoolType,
      schoolYear,
      schoolName: node.school?.schoolName || "",
      imageUrl: imageUrl || null,
      mimeType,
      mediaType: mimeType.startsWith("video/") ? "video" : imageUrl ? "image" : "none",
    };
  });

  return {
    testimonials,
    hasNextPage,
    pageInfo: { hasNextPage },
  };
}

export async function fetchTestimonialYears(schoolType = SITE_SCHOOL_TYPE) {
  const years = new Set();
  let skip = 0;
  const first = 100;
  let hasNext = true;

  while (hasNext) {
    const data = await hygraphRequest(GET_TESTIMONIAL_YEARS, { schoolType, first, skip });
    const connection = data?.testimonialsConnection;
    const edges = connection?.edges ?? [];
    for (const edge of edges) {
      const year = edge?.node?.school?.schoolYear ?? edge?.node?.schoolYear;
      if (year != null && year !== "") years.add(String(year));
    }
    hasNext = Boolean(connection?.pageInfo?.hasNextPage);
    skip += first;
    if (!edges.length) break;
  }

  return [...years].sort((a, b) => Number(b) - Number(a));
}

export async function fetchCommunityVoices({
  schoolType = SITE_SCHOOL_TYPE,
  first = 10,
  skip = 0,
} = {}) {
  const data = await hygraphRequest(GET_COMMUNITY_VOICES, { schoolType, first, skip });
  const connection = data?.communityVoicesConnection;
  const edges = connection?.edges ?? [];

  return {
    items: edges.map((edge) => ({
      id: edge?.node?.id,
      voice: edge?.node?.voice || [],
    })),
    pageInfo: connection?.pageInfo || { hasNextPage: false },
  };
}

export async function fetchSchoolGallery(id, first = 12, skip = 0) {
  if (!assertSchoolId(id)) {
    return { items: [], total: 0, pageInfo: { hasNextPage: false } };
  }

  const data = await hygraphRequest(GET_SCHOOL_GALLERY, { id });
  const school = data?.school;
  if (!school || school.schoolType !== SITE_SCHOOL_TYPE) {
    return { items: [], total: 0, pageInfo: { hasNextPage: false } };
  }

  const all = (school.gallery || []).map(mapMedia).filter(Boolean);
  const start = Math.max(0, skip);
  const size = Math.max(1, first);
  return {
    items: all.slice(start, start + size),
    total: all.length,
    pageInfo: { hasNextPage: start + size < all.length },
  };
}

export async function fetchActivityTypes({ schoolType = SITE_SCHOOL_TYPE } = {}) {
  const data = await hygraphRequest(activityTypesQuery(schoolType));
  const edges = data?.activityTypesConnection?.edges ?? [];
  return edges.map((edge) => mapActivityType(edge?.node)).filter(Boolean);
}

export async function fetchActivityContents({ first = 12, skip = 0, schoolId, activityType } = {}) {
  const query = activityContentsQuery({ schoolId, activityTypeId: activityType });
  const data = await hygraphRequest(query, { first, skip });
  const connection = data?.activityContentsConnection;
  const edges = connection?.edges ?? [];

  return {
    items: edges.map((edge) => mapActivity(edge.node)),
    pageInfo: connection?.pageInfo || { hasNextPage: false },
  };
}

