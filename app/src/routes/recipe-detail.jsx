import { redirect, useLoaderData, useSearchParams } from "react-router-dom";
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { FormatListBulleted as List } from "@mui/icons-material";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { datastore } from "../datastore";
import { getDevelopersString, isPublic } from "../utils";
import Navigation from "../components/Navigation";
import RecipeDefinition from "../components/RecipeDefinition";
import { isBucketLocation } from "../bucket";

function versionUrl(recipe) {
  return `/recipes/${recipe.parent_id}?version=${recipe.id}`;
}

export async function loader({ params }) {
  // `recipeId` is the ID of the parent WorkflowRecipe. For older links,
  // it may be the ID of a recipe version: then we redirect to its parent.
  const groups = await datastore.getRecipeGroups();
  const group = groups.find((g) => g.id === params.recipeId);
  if (group) {
    return { group };
  }
  for (const g of groups) {
    const version = g.versions.find((v) => v.id === params.recipeId);
    if (version) {
      // a version without a parent forms a group of its own, so is found above
      return redirect(versionUrl(version));
    }
  }
  // perhaps a version that was not in the list
  const recipe = await datastore.getRecipe(params.recipeId);
  if (recipe && recipe.parent_id) {
    return redirect(versionUrl(recipe));
  }
  if (recipe && recipe.id) {
    return { group: { id: recipe.id, name: recipe.name, versions: [recipe] } };
  }
  throw new Response("", { status: 404, statusText: "Workflow recipe not found" });
}

function RecipeDetail() {
  const { group } = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const latest = group.versions[0];
  const recipe =
    group.versions.find((v) => v.id === searchParams.get("version")) || latest;

  const handleVersionChange = (event) => {
    setSearchParams({ version: event.target.value }, { replace: true });
  };

  return (
    <div id="recipe">
      <Navigation location={["Recipes", group.name]} />

      <Paper sx={{ padding: 2, margin: 1, bgcolor: "#dddddd" }}>
        <Stack
          direction="row"
          spacing={2}
          justifyContent="space-between"
          alignItems="flex-start"
        >
          <Typography variant="h2" gutterBottom>
            {group.name}
          </Typography>
          <FormControl sx={{ minWidth: 180 }} size="small">
            <InputLabel id="select-version">Version</InputLabel>
            <Select
              labelId="select-version"
              value={recipe.id}
              label="Version"
              onChange={handleVersionChange}
              sx={{ bgcolor: "white" }}
            >
              {group.versions.map((v) => (
                <MenuItem value={v.id} key={v.id}>
                  {v.version_identifier}
                  {v.id === latest.id && group.versions.length > 1 && " (latest)"}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
        <Typography variant="body1" gutterBottom>
          {getDevelopersString(recipe.developers)}
        </Typography>
        <Typography variant="caption" gutterBottom display="block">
          <b>Type:</b> {recipe.type || "unknown"}{" "}
          <b>Recipe version ID:</b> {recipe.id}{" "}
          {isPublic(recipe) ? (
            <b>Public</b>
          ) : (
            <>
              <b>Private</b> (collab: {recipe.project_id})
            </>
          )}
        </Typography>
        {!isBucketLocation(recipe.location) && (
          <Button
            variant="outlined"
            startIcon={<List />}
            href={recipe.location}
            target="_blank"
          >
            View recipe definition
          </Button>
        )}
      </Paper>

      <Paper sx={{ padding: 2, margin: 1 }}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: "h2",
            h2: "h3",
            h3: "h4",
          }}
        >
          {recipe.description}
        </ReactMarkdown>
      </Paper>

      {recipe.version_innovation && (
        <Paper sx={{ padding: 2, margin: 1 }}>
          <Typography variant="h4" gutterBottom>
            What's new in this version
          </Typography>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{recipe.version_innovation}</ReactMarkdown>
        </Paper>
      )}

      {isBucketLocation(recipe.location) && (
        <RecipeDefinition key={recipe.id} location={recipe.location} alias={recipe.alias} />
      )}
    </div>
  );
}

export default RecipeDetail;
