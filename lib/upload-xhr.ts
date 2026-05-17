export async function xhrUploadMultipart(args: {
  url: string;
  formData: FormData;
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
}): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", args.url);
    xhr.responseType = "text";
    xhr.withCredentials = true;

    xhr.upload.onprogress = (ev) => {
      if (!args.onProgress || !ev.lengthComputable) return;
      if (ev.total <= 0) return;
      args.onProgress(Math.min(1, ev.loaded / ev.total));
    };

    xhr.onerror = () => reject(new Error("Network error"));

    xhr.onload = () => {
      resolve(
        new Response(xhr.responseText, {
          status: xhr.status,
          headers: new Headers({
            "content-type": xhr.getResponseHeader("content-type") ?? "application/json",
          }),
        }),
      );
    };

    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));

    if (args.signal) {
      if (args.signal.aborted) xhr.abort();
      else args.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }

    xhr.send(args.formData);
  });
}
