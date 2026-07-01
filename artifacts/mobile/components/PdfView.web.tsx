import React from "react";

export function PdfView({ uri, onError }: { uri: string; onError?: () => void }) {
  return React.createElement("iframe", {
    src: uri,
    title: "Document preview",
    onError,
    style: { flex: 1, width: "100%", height: "100%", border: "none" },
  });
}
