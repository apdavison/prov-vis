import React from "react";
import { Link } from "react-router-dom";
import { ZoomIn } from "@mui/icons-material";
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { fullName, getTimeStamp, getRecipeName } from "../utils";

function recipeUrl(recipe) {
  if (recipe.parent_id) {
    return `/recipes/${recipe.parent_id}?version=${recipe.id}`;
  }
  return `/recipes/${recipe.id}`;
}

function RecipeLink(props) {
  const recipe_name = getRecipeName(props.recipe);
  if (props.recipe) {
    return (
      <Link to={recipeUrl(props.recipe)}>
        {props.recipe.parent_name || getRecipeName(props.recipe)}
        {props.recipe.version_identifier && ` (${props.recipe.version_identifier})`}
      </Link>
    );
  } else {
    return recipe_name;
  }
}

function WorkflowTable(props) {
  return (
    <TableContainer component={Paper}>
      <Table sx={{ minWidth: 650 }} aria-label="list of workflow runs">
        <TableHead>
          <TableRow sx={{ bgcolor: "#dddddd" }}>
            <TableCell></TableCell>
            <TableCell>Timestamp</TableCell>
            <TableCell align="left">Recipe</TableCell>
            <TableCell>Run by</TableCell>
            <TableCell>Collab</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {props.workflows.map((workflow) => (
            <TableRow
              key={workflow.id}
              sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
            >
              <TableCell>
                <Link to={workflow.id}>
                  <ZoomIn />
                </Link>
              </TableCell>
              <TableCell>{getTimeStamp(workflow.stages)}</TableCell>
              <TableCell>
                <RecipeLink recipe={workflow.recipe} />
              </TableCell>
              <TableCell>{fullName(workflow.started_by)}</TableCell>
              <TableCell>{workflow.project_id}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default WorkflowTable;
