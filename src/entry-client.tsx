import { hydrate } from "@solidjs/web";
import Document from "./Document";
import App from "./App";

hydrate(
  () => (
    <Document>
      <App url={location.href} />
    </Document>
  ),
  document,
);
