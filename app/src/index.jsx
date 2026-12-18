import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Avatar, CssBaseline, AppBar, Toolbar, Typography, Container } from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { green } from '@mui/material/colors';

import "./index.css";
import { datastore } from "./datastore";
import Home from "./routes/home";
import ErrorPage from "./error-page";
import Workflows, { loader as workflowsLoader } from "./routes/workflows";
import Workflow, { loader as workflowLoader } from "./routes/workflow-detail";
import WorkflowGraph from "./routes/workflow-graph";
import Recipes, { loader as recipesLoader } from "./routes/recipes";
import Recipe, { loader as recipeLoader } from "./routes/recipe-detail";
import initAuth from './auth';


const theme = createTheme({
  typography: {
    h2: {
      fontSize: "1.6rem"
    },
    h3: {
      fontSize: "1.3rem"
    },
    h4: {
      fontSize: "1.2rem"
    }
  },
  palette: {
    primary: {
      main: green[700],
    },
    background: {
      default: "#f7f7f7"
    }
  }
});

// The routes are created by renderApp, after authentication: creating the router runs the
// loaders for the current URL, and the loaders need the token
const routes = [
  {
    path: "/",
    element: <Home />,
    errorElement: <ErrorPage />,
  },
  {
    path: "workflows/",
    element: <Workflows />,
    loader: workflowsLoader,
    errorElement: <ErrorPage />,
  },
  {
    path: "workflows/:workflowId",
    element: <Workflow />,
    loader: workflowLoader,
    errorElement: <ErrorPage />,
  },
  {
    path: "workflows/:workflowId/graph",
    element: <WorkflowGraph />,
    loader: workflowLoader,
    errorElement: <ErrorPage />,
  },
  {
    path: "recipes/",
    element: <Recipes />,
    loader: recipesLoader,
    errorElement: <ErrorPage />,
  },
  {
    path: "recipes/:recipeId",
    element: <Recipe />,
    loader: recipeLoader,
    errorElement: <ErrorPage />,
  },

];


function renderApp(auth) {
  datastore.auth = auth;
  const router = createBrowserRouter(routes);
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppBar position="relative" sx={{ backgroundImage: "linear-gradient(to right, #00395d, #5cc766)"}} >
          <Toolbar>
            <Avatar sx={{ mr: 2 }} alt="EBRAINS" src="/favicon.png" />
            <Typography variant="h6" color="inherit" noWrap>
              EBRAINS: workflow provenance (alpha)
            </Typography>
          </Toolbar>
        </AppBar>
        <main>
          <Container maxWidth="xl" >
            <RouterProvider router={router} />
          </Container>
        </main>
      </ThemeProvider>
    </React.StrictMode>
  );
};


// In development, if VITE_DEV_TOKEN is set in .env.local, use it directly.
// Otherwise fall through to the normal Keycloak login flow.
// See .env.local.example for setup instructions.
if (import.meta.env.DEV && import.meta.env.VITE_DEV_TOKEN) {
  sessionStorage.setItem("token", import.meta.env.VITE_DEV_TOKEN);
  window.addEventListener("DOMContentLoaded", () => renderApp({ token: import.meta.env.VITE_DEV_TOKEN }));
} else {
  window.addEventListener("DOMContentLoaded", () => initAuth(renderApp));
}
