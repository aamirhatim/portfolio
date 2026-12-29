import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { FirebaseAppContext } from "../../context/firebaseAppContext";
import { loadImgIntoCache } from "../firestoreLib";
import { isSafeStorageFilename } from "../urlUtils";

const MOBILE_MEDIA_QUERY = "(max-width: 1023.98px)";
const mobileMediaListeners = new Set<() => void>();
let mobileMediaQueryList: MediaQueryList | null = null;

function notifyMobileMediaListeners() {
  for (const listener of mobileMediaListeners) {
    listener();
  }
}

function subscribeIsMobile(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  if (!mobileMediaQueryList) {
    mobileMediaQueryList = window.matchMedia(MOBILE_MEDIA_QUERY);
    mobileMediaQueryList.addEventListener("change", notifyMobileMediaListeners);
  }
  mobileMediaListeners.add(listener);
  return () => {
    mobileMediaListeners.delete(listener);
    if (mobileMediaListeners.size === 0 && mobileMediaQueryList) {
      mobileMediaQueryList.removeEventListener("change", notifyMobileMediaListeners);
      mobileMediaQueryList = null;
    }
  };
}

function getIsMobileSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return mobileMediaQueryList
    ? mobileMediaQueryList.matches
    : window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribeIsMobile, getIsMobileSnapshot, () => false);
}

function isDirectImageUrl(url: string): boolean {
  if (!url || url.startsWith("//")) return false;
  if (url.startsWith("/")) return true;
  return url.startsWith("https://");
}

function getPreviewOverride(
  previewUrls: Record<string, string> | undefined,
  key: string
): string | null {
  if (!previewUrls || !key || !Object.hasOwn(previewUrls, key)) return null;
  const candidate = previewUrls[key];
  if (typeof candidate !== "string") return null;
  if (
    candidate.startsWith("blob:") ||
    candidate.startsWith("https://") ||
    (candidate.startsWith("/") && !candidate.startsWith("//"))
  ) {
    return candidate;
  }
  return null;
}

export interface UseResolvedArticleImageOptions {
  projectId: string;
  url: string;
  imagePreviewUrls?: Record<string, string>;
}

/**
 * Resolves an article image URL (staged `blob:` override, direct `https://` or `/path`,
 * or Firebase Storage `proj_img/{projectId}/article/{filename}`), tracks bitmap load/error
 * state (including optional `naturalAspectRatio` captured from `onLoad` dimensions), and
 * manages responsive mobile lightbox open state.
 */
export function useResolvedArticleImage({
  projectId,
  url,
  imagePreviewUrls,
}: UseResolvedArticleImageOptions) {
  const firebaseAppContext = useContext(FirebaseAppContext);
  const trimmedUrl = typeof url === "string" ? url.trim() : "";
  const previewOverrideUrl = getPreviewOverride(imagePreviewUrls, trimmedUrl);
  const directUrl = previewOverrideUrl ?? (isDirectImageUrl(trimmedUrl) ? trimmedUrl : null);
  const validStorageFile = Boolean(trimmedUrl && isSafeStorageFilename(trimmedUrl));
  const imgPath =
    directUrl ?? (validStorageFile ? `proj_img/${projectId}/article/${trimmedUrl}` : "");

  const [loadedState, setLoadedState] = useState<{
    path: string;
    url: string | null;
  } | null>(null);
  const [imgStatus, setImgStatus] = useState<{
    url: string;
    status: "loaded" | "error";
    aspectRatio?: number;
  } | null>(null);

  const isMobile = useIsMobile();
  const [prevIsMobile, setPrevIsMobile] = useState(isMobile);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (prevIsMobile !== isMobile) {
    setPrevIsMobile(isMobile);
    if (!isMobile && isLightboxOpen) {
      setIsLightboxOpen(false);
    }
  }

  useEffect(() => {
    if (!imgPath || directUrl || !firebaseAppContext) return;

    let active = true;

    loadImgIntoCache(firebaseAppContext, imgPath)
      .then((resolved) => {
        if (!active) return;
        setLoadedState({ path: imgPath, url: resolved ?? null });
      })
      .catch(() => {
        if (active) {
          setLoadedState({ path: imgPath, url: null });
        }
      });

    return () => {
      active = false;
    };
  }, [directUrl, firebaseAppContext, imgPath]);

  const isResolvingUrl =
    Boolean(imgPath) && !directUrl && Boolean(firebaseAppContext) && loadedState?.path !== imgPath;
  const resolvedUrl =
    directUrl ?? (loadedState?.path === imgPath ? loadedState.url : null);
  const isImageDownloading = Boolean(resolvedUrl) && imgStatus?.url !== resolvedUrl;
  const hasImageError =
    Boolean(resolvedUrl) &&
    imgStatus?.url === resolvedUrl &&
    imgStatus.status === "error";
  const naturalAspectRatio =
    resolvedUrl && imgStatus?.url === resolvedUrl && imgStatus.status === "loaded"
      ? imgStatus.aspectRatio
      : undefined;
  const isLoading = isResolvingUrl || isImageDownloading;
  const canEnlarge = isMobile && !isLoading && Boolean(resolvedUrl) && !hasImageError;

  const markLoaded = (loadedUrl: string, naturalWidth?: number, naturalHeight?: number) => {
    const ratio =
      (naturalWidth ?? 0) > 0 && (naturalHeight ?? 0) > 0
        ? naturalWidth! / naturalHeight!
        : undefined;
    const aspectRatio = ratio !== undefined && Number.isFinite(ratio) ? ratio : undefined;
    setImgStatus({ url: loadedUrl, status: "loaded", aspectRatio });
  };
  const markError = (failedUrl: string) => setImgStatus({ url: failedUrl, status: "error" });

  return {
    trimmedUrl,
    resolvedUrl,
    isLoading,
    isImageDownloading,
    hasImageError,
    naturalAspectRatio,
    canEnlarge,
    isLightboxOpen,
    setIsLightboxOpen,
    markLoaded,
    markError,
  };
}
