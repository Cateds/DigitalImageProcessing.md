import { renderToString } from "@solidjs/web";
import Document from "./Document";
import App from "./App";

export function render(request: Request) {
  // The per-request seam: content loading happens here, data passes to App.
  const url = request.url;
  return renderToString(() => (
    <Document>
      <App url={url} />
    </Document>
  ));
}
