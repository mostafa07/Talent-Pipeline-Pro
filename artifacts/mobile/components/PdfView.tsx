import React from "react";
import { WebView } from "react-native-webview";

export function PdfView({ uri, onError }: { uri: string; onError?: () => void }) {
  return (
    <WebView
      source={{ uri }}
      style={{ flex: 1, backgroundColor: "transparent" }}
      originWhitelist={["*"]}
      onError={onError}
      onHttpError={onError}
      startInLoadingState
    />
  );
}
