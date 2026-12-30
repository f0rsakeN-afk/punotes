export type GoogleLinkKind = "drive" | "document" | "spreadsheet" | "presentation";

export interface GoogleLink {
  kind: GoogleLinkKind;
  id: string;
  previewUrl: string;
  downloadUrl: string;
}

const GOOGLE_DRIVE_HOST = "drive.google.com";
const GOOGLE_DOCS_HOST = "docs.google.com";
const IMAGEKIT_HOST = "ik.imagekit.io";
const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
const DRIVE_FILE_PATH = /^\/file\/d\/([^/]+)(?:\/|$)/;
const DOCS_PATH =
  /^\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([^/]+)(?:\/|$)/;

const DOCS_KIND_BY_PATH: Record<
  string,
  Exclude<GoogleLinkKind, "drive">
> = {
  document: "document",
  spreadsheets: "spreadsheet",
  presentation: "presentation",
};

function isValidId(value: string | null | undefined): value is string {
  return (
    typeof value === "string" && ID_PATTERN.test(value) && value.length <= 200
  );
}

function buildGoogleLink(kind: GoogleLinkKind, id: string): GoogleLink {
  if (kind === "drive") {
    return {
      kind,
      id,
      previewUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    };
  }

  if (kind === "document") {
    return {
      kind,
      id,
      previewUrl: `https://docs.google.com/document/d/${id}/preview`,
      downloadUrl: `https://docs.google.com/document/d/${id}/export?format=pdf`,
    };
  }

  if (kind === "spreadsheet") {
    return {
      kind,
      id,
      previewUrl: `https://docs.google.com/spreadsheets/d/${id}/preview`,
      downloadUrl: `https://docs.google.com/spreadsheets/d/${id}/export?format=pdf`,
    };
  }

  return {
    kind,
    id,
    previewUrl: `https://docs.google.com/presentation/d/${id}/preview`,
    downloadUrl: `https://docs.google.com/presentation/d/${id}/export/pdf`,
  };
}

/**
 * Parse a supported Google Drive/Docs link into its kind, file ID, and the
 * preview/download URLs the app uses. Returns null for unsupported links.
 */
export const parseGoogleLink = (url: string): GoogleLink | null => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;

  if (parsed.hostname === GOOGLE_DRIVE_HOST) {
    const pathMatch = parsed.pathname.match(DRIVE_FILE_PATH);
    const pathId = pathMatch?.[1];
    const queryId = parsed.searchParams.get("id");
    const id = isValidId(pathId)
      ? pathId
      : isValidId(queryId)
        ? queryId
        : null;
    return id ? buildGoogleLink("drive", id) : null;
  }

  if (parsed.hostname === GOOGLE_DOCS_HOST) {
    const match = parsed.pathname.match(DOCS_PATH);
    if (!match) return null;
    const [, type, id] = match;
    if (!isValidId(id)) return null;
    const kind = DOCS_KIND_BY_PATH[type];
    return kind ? buildGoogleLink(kind, id) : null;
  }

  return null;
};

/**
 * Accepts Google Drive/Docs links and ImageKit URLs for stored resources.
 */
export const isAllowedResourceUrl = (url: string): boolean => {
  if (parseGoogleLink(url)) return true;

  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === IMAGEKIT_HOST;
  } catch {
    return false;
  }
};

export const getFileId = (url: string): string | null => {
  return parseGoogleLink(url)?.id ?? null;
};

export const getPreviewUrl = (url: string): string => {
  return parseGoogleLink(url)?.previewUrl ?? url;
};

export const getDownloadUrl = (url: string): string => {
  return parseGoogleLink(url)?.downloadUrl ?? url;
};
