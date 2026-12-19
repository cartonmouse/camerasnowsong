import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import records from "./data/photos.json";
import { withAlbumNumbers } from "./lib/heroCaption.js";

const photos = withAlbumNumbers(records.filter(photo => !photo.hidden));

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App photos={photos} />
  </React.StrictMode>
);

