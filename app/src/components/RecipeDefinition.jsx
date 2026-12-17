import React from "react";
import { useLocation } from "react-router-dom";
import {
  Alert,
  Box,
  Link,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { Download } from "@mui/icons-material";
import ProgressIndicator from "./ProgressIndicator";
import { listBucketFolder, fetchText, defaultFile } from "../bucket";

const MAX_DISPLAY_BYTES = 1000000;

function isText(file) {
  return (
    (file.contentType || "").startsWith("text/") ||
    /\.(cwl|ya?ml|json|md|py|txt|sh|smk)$/.test(file.name) ||
    file.name.endsWith("Snakefile")
  );
}

const URL_PATTERN = /https?:\/\/[^\s"'<>`]+/g;

function linkify(text) {
  // the text, with each http(s) URL as a link; trailing punctuation is left out of the link
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(/[.,;:!?)\]}]+$/, "");
    parts.push(text.slice(last, match.index));
    parts.push(
      <Link key={match.index} href={url} target="_blank" rel="noopener noreferrer">
        {url}
      </Link>
    );
    last = match.index + url.length;
  }
  parts.push(text.slice(last));
  return parts;
}

// Shows the files of a recipe stored in a Data Proxy bucket folder,
// with the content of the selected file (by default, the CWL file).
function RecipeDefinition({ location, alias }) {
  const [files, setFiles] = React.useState(null);
  const [selected, setSelected] = React.useState(null);
  const [content, setContent] = React.useState(null);
  const [error, setError] = React.useState(null);
  const routerLocation = useLocation();
  const panel = React.useRef(null);

  React.useEffect(() => {
    let cancelled = false;
    setFiles(null);
    setError(null);
    listBucketFolder(location)
      .then((result) => {
        if (!cancelled) {
          setFiles(result);
          setSelected(defaultFile(result, alias));
        }
      })
      .catch((err) => !cancelled && setError(`Could not list the recipe files: ${err.message}`));
    return () => {
      cancelled = true;
    };
  }, [location, alias]);

  React.useEffect(() => {
    let cancelled = false;
    setContent(null);
    if (selected && isText(selected) && selected.bytes <= MAX_DISPLAY_BYTES) {
      fetchText(selected.url)
        .then((text) => !cancelled && setContent(text))
        .catch((err) => !cancelled && setContent(`Could not load ${selected.name}: ${err.message}`));
    }
    return () => {
      cancelled = true;
    };
  }, [selected]);

  React.useEffect(() => {
    // the recipe table's "View recipe definition" button links to #definition
    if (routerLocation.hash === "#definition" && content !== null && panel.current) {
      panel.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [routerLocation.hash, content]);

  let viewer;
  if (!selected) {
    viewer = <Typography>This folder contains no files.</Typography>;
  } else if (!isText(selected) || selected.bytes > MAX_DISPLAY_BYTES) {
    viewer = <Typography>This file cannot be displayed here: use the download link.</Typography>;
  } else if (content === null) {
    viewer = <ProgressIndicator />;
  } else {
    viewer = (
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 1,
          bgcolor: "#f5f5f5",
          overflow: "auto",
          maxHeight: "70vh",
          fontSize: "0.85rem",
        }}
      >
        {linkify(content)}
      </Box>
    );
  }

  return (
    <Paper sx={{ padding: 2, margin: 1 }} id="definition" ref={panel}>
      <Typography variant="h4" gutterBottom>
        Recipe definition
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {!error && files === null && <ProgressIndicator />}
      {files && (
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <List dense sx={{ minWidth: 240, flexShrink: 0 }} aria-label="recipe files">
            {files.map((file) => (
              <ListItemButton
                key={file.name}
                selected={selected && file.name === selected.name}
                onClick={() => setSelected(file)}
              >
                <ListItemText primary={file.name} />
              </ListItemButton>
            ))}
          </List>
          {selected && (
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography variant="subtitle1">{selected.name}</Typography>
                <Link href={selected.url} underline="hover" sx={{ display: "flex", alignItems: "center" }}>
                  <Download fontSize="small" /> Download
                </Link>
              </Stack>
              {viewer}
            </Box>
          )}
        </Stack>
      )}
    </Paper>
  );
}

export { linkify };
export default RecipeDefinition;
