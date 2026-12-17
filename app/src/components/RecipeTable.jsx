import React from "react";
import { Link } from "react-router-dom";
import { ZoomIn, FormatListBulleted as List } from "@mui/icons-material";
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import { getDevelopersString, isPublic } from "../utils";
import { isBucketLocation, recipeDockerImages } from "../bucket";

// The Docker images of a recipe, read from its CWL file after the table has rendered
function DockerImageCell({ recipe }) {
  const [images, setImages] = React.useState(null);
  React.useEffect(() => {
    let cancelled = false;
    recipeDockerImages(recipe)
      .then((result) => !cancelled && setImages(result))
      .catch(() => !cancelled && setImages([]));
    return () => {
      cancelled = true;
    };
  }, [recipe]);
  if (images === null) {
    return <Skeleton width={160} />;
  }
  // the image name, e.g. "storage" for "docker-registry.ebrains.eu/workflow-components/storage"
  return images.map((image) => (
    <Tooltip key={image} title={image}>
      <Box sx={{ fontFamily: "monospace", fontSize: "0.8rem", width: "fit-content" }}>
        {image.split("/").pop()}
      </Box>
    </Tooltip>
  ));
}

function RecipeTable(props) {
  const [typeFilter, setTypeFilter] = React.useState("");

  let availableTypeFilters = new Set();
  props.groups.forEach((group) => {
    group.versions.forEach((recipe) => {
      availableTypeFilters.add(recipe.type || "unknown");
    });
  });
  availableTypeFilters = Array.from(availableTypeFilters);

  const handleChange = (event) => {
    setTypeFilter(event.target.value);
  };

  const filterByType = (group) => {
    if (typeFilter) {
      return group.versions.some((recipe) => (recipe.type || "unknown") === typeFilter);
    } else {
      return true;
    }
  };

  return (
    <React.Fragment>
      <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mb: 2 }}>
        <FormControl sx={{ m: 1, minWidth: 240 }} size="small">
          <InputLabel id="select-type-filter">Filter by type</InputLabel>
          <Select
            labelId="select-type-filter"
            id="select-type-filter"
            value={typeFilter}
            label="Filter by type"
            onChange={handleChange}
          >
            <MenuItem value="">
              <em>Show all</em>
            </MenuItem>
            {availableTypeFilters.map((name) => (
              <MenuItem value={name} key={name}>{name}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} aria-label="list of workflow recipes">
          <TableHead>
            <TableRow sx={{ bgcolor: "#dddddd" }}>
              <TableCell></TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Latest version</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Authors</TableCell>
              <TableCell>Docker image</TableCell>
              <TableCell>Definition</TableCell>
              <TableCell>Access</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {props.groups.filter(filterByType).map((group) => {
              const recipe = group.versions[0];  // the latest version
              return (
              <TableRow
                key={group.id}
                sx={{
                  "&:last-child td, &:last-child th": { border: 0 },
                }}
              >
                <TableCell>
                  <Link to={`/recipes/${group.id}`}>
                    <ZoomIn />
                  </Link>
                </TableCell>
                <TableCell>{group.name}</TableCell>
                <TableCell>{recipe.version_identifier}</TableCell>
                <TableCell>{recipe.type || "unknown"}</TableCell>
                <TableCell>{getDevelopersString(recipe.developers)}</TableCell>
                <TableCell>
                  <DockerImageCell recipe={recipe} />
                </TableCell>
                <TableCell>
                  <Button
                    variant="outlined"
                    startIcon={<List />}
                    {...(isBucketLocation(recipe.location)
                      ? // shown on the recipe's own page
                        { component: Link, to: `/recipes/${group.id}#definition` }
                      : { href: recipe.location, target: "_blank" })}
                  >
                    View recipe definition
                  </Button>
                </TableCell>
                <TableCell>{isPublic(recipe) ? "Public" : "Private"}</TableCell>
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </React.Fragment>
  );
}

export default RecipeTable;
