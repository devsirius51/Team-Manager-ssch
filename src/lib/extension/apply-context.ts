export const EXTENSION_APPLY_CONTEXT_MESSAGE = "agency:apply-context";
export const EXTENSION_APPLY_CONTEXT_EVENT = "agency:apply-context";
export const EXTENSION_EXTENSION_ID_ATTR = "data-agency-extension-id";
export const APPLY_CONTEXT_SESSION_KEY = "agency:apply-context";
export const APPLY_CONTEXT_LOCAL_KEY = "agency:apply-context";
export const EXTENSION_ID_LOCAL_KEY = "agency-extension-id";

export interface ExtensionApplyContext {
  jobId: string;
  profileId: string;
  jobTitle: string;
  company: string;
  profileName: string;
  jobUrl: string;
  setAt: string;
}

type ChromeRuntime = {
  sendMessage: (
    extensionId: string,
    message: unknown,
    callback?: () => void,
  ) => void;
  lastError?: { message?: string };
};

function getChromeRuntime(): ChromeRuntime | undefined {
  const chrome = (window as Window & { chrome?: { runtime?: ChromeRuntime } }).chrome;
  return chrome?.runtime;
}

function getExtensionId(): string | null {
  try {
    return (
      localStorage.getItem(EXTENSION_ID_LOCAL_KEY) ??
      document.documentElement.getAttribute(EXTENSION_EXTENSION_ID_ATTR)
    );
  } catch {
    return document.documentElement.getAttribute(EXTENSION_EXTENSION_ID_ATTR);
  }
}

function persistContextInWebStorage(payload: ExtensionApplyContext): void {
  const serialized = JSON.stringify(payload);
  try {
    sessionStorage.setItem(APPLY_CONTEXT_SESSION_KEY, serialized);
    localStorage.setItem(APPLY_CONTEXT_LOCAL_KEY, serialized);
  } catch {
    // Ignore quota / privacy errors.
  }
}

function sendContextToExtensionRuntime(payload: ExtensionApplyContext): void {
  const runtime = getChromeRuntime();
  const extensionId =
    getExtensionId() ?? process.env.NEXT_PUBLIC_AGENCY_EXTENSION_ID?.trim() ?? null;
  if (!runtime?.sendMessage || !extensionId) return;

  runtime.sendMessage(
    extensionId,
    { type: "SET_APPLY_CONTEXT", payload },
    () => {
      void runtime.lastError;
    },
  );
}

function broadcastApplyContext(payload: ExtensionApplyContext): void {
  window.postMessage(
    { type: EXTENSION_APPLY_CONTEXT_MESSAGE, payload },
    window.location.origin,
  );

  sendContextToExtensionRuntime(payload);
}

function ensureHandoffIframe(payload: Omit<ExtensionApplyContext, "setAt">): void {
  const params = new URLSearchParams({
    jobId: payload.jobId,
    profileId: payload.profileId,
    jobTitle: payload.jobTitle,
    company: payload.company,
    profileName: payload.profileName,
    jobUrl: payload.jobUrl,
    embed: "1",
  });

  let frame = document.getElementById("agency-apply-handoff") as HTMLIFrameElement | null;
  if (!frame) {
    frame = document.createElement("iframe");
    frame.id = "agency-apply-handoff";
    frame.title = "Extension handoff";
    frame.style.cssText =
      "position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none";
    document.body.appendChild(frame);
  }

  frame.src = `/extension/handoff?${params.toString()}`;
}

export function postApplyContextToExtension(
  context: Omit<ExtensionApplyContext, "setAt">,
): void {
  if (typeof window === "undefined") return;
  if (!context.jobId?.trim() || !context.profileId?.trim()) return;

  const payload: ExtensionApplyContext = {
    ...context,
    setAt: new Date().toISOString(),
  };

  persistContextInWebStorage(payload);

  const post = () => broadcastApplyContext(payload);

  post();
  ensureHandoffIframe(context);

  let attempts = 0;
  const retryTimer = window.setInterval(() => {
    post();
    attempts += 1;
    if (attempts >= 24) {
      window.clearInterval(retryTimer);
    }
  }, 250);
}
