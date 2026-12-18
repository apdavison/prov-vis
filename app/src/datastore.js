import { USE_TEST_DATA, baseUrl } from "./globals";
import testDataWorkflows from "./test-data/workflows.json";
import testDataRecipes from "./test-data/recipes.json";


// Stuff for making test data behave more like real data

let fakeCache = {};

async function fakeNetwork(key) {
  if (!key) {
    fakeCache = {};
  }

  if (fakeCache[key]) {
    return;
  }

  fakeCache[key] = true;
  return new Promise((res) => {
    setTimeout(res, Math.random() * 800);
  });
}

// end

function isEmpty(obj) {
  return Object.keys(obj).length === 0;
}

function isAlmostEmpty(obj) {
  return Object.keys(obj).length <= 1;
}

function byDate(obj1, obj2) {
  // most recent first
  if (obj1.stages[0].start_time < obj2.stages[0].start_time) {
    return 1;
  }
  if (obj1.stages[0].start_time > obj2.stages[0].start_time) {
    return -1;
  }
  return 0;
}

function byName(obj1, obj2) {
  if (obj1.name > obj2.name) {
    return 1;
  }
  if (obj1.name < obj2.name) {
    return -1;
  }
  return 0;
}

function byVersionDescending(obj1, obj2) {
  // newest release first; versions without a release date go last.
  // Version labels are only a tie-breaker, since their formats vary (e.g. "v0.1" and "0.2")
  if (obj1.release_date !== obj2.release_date) {
    if (!obj1.release_date) return 1;
    if (!obj2.release_date) return -1;
    return obj1.release_date < obj2.release_date ? 1 : -1;
  }
  return (obj2.version_identifier || "").localeCompare(
    obj1.version_identifier || "", undefined, { numeric: true }
  );
}

class DataStore {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cache = {
      workflows: {},
      recipes: {},
    };
  }

  get_request_config() {
    let token = sessionStorage.getItem("token");
    return {
      headers: {
        Authorization: "Bearer " + token,
      },
    }
  }

  async getWorkflows(collabSpace, searchFilters) {
    if (USE_TEST_DATA) {
      await fakeNetwork("testdata");
      const workflows = testDataWorkflows.sort(byDate);
      for (const index in workflows) {
        workflows[index].recipe = await this.getRecipe(workflows[index].recipe_id);
      }
      console.log(workflows);
      return workflows;
    }

    if (isAlmostEmpty(this.cache.workflows)) {
      // if the cache is empty or contains a single item
      // we probably need to get all workflows
      console.log(baseUrl);
      let url = baseUrl + "/workflows/";
      if (collabSpace) {
        searchFilters.space = collabSpace;
      }
      if (searchFilters) {
        const query_params = new URLSearchParams(searchFilters).toString();
        url += "?" + query_params;
      }
      const config = this.get_request_config();
      console.log("Getting workflow executions from " + url);
      //return axios.get(url, config)
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`Failed to fetch workflow runs: ${response.status}`);
      }
      const workflows = await response.json()
      console.log(workflows);
      const uniqueRecipeIds = [...new Set(
        workflows.filter(w => w.recipe_id).map(w => w.recipe_id)
      )];
      await Promise.all(uniqueRecipeIds.map(id => this.getRecipe(id)));
      for (const index in workflows) {
        workflows[index].recipe = this.cache.recipes[workflows[index].recipe_id] || null;
        this.cache.workflows[workflows[index].id] = workflows[index];
      }
    }
    console.log(this.cache.workflows);
    const workflowArray = Object.values(this.cache.workflows);
    console.log(workflowArray);
    return workflowArray
  }

  async getWorkflow(uuid) {
    console.log("Getting workflow with id ", uuid);
    if (USE_TEST_DATA) {
      for (const index in testDataWorkflows) {
        const workflow = testDataWorkflows[index];
        if (workflow.id === uuid) {
          console.log(workflow);
          for (const index in workflow.stages) {
            workflow.stages[index].recipe = await this.getRecipe(workflow.stages[index].recipe_id)
          }
          return workflow;
        }
      }
      return null;
    }
    if (!this.cache.workflows[uuid]) {
      let url = baseUrl + "/workflows/" + uuid;
      const config = this.get_request_config();
      console.log("Getting workflow from " + url);
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? "Workflow run not found"
            : `Failed to fetch workflow run: ${response.status}`
        );
      }
      let workflow = await response.json();
      if (workflow.recipe_id) {
        workflow.recipe = await this.getRecipe(workflow.recipe_id);
      }
      this.cache.workflows[uuid] = workflow;
    }
    let workflow = this.cache.workflows[uuid];
    for (const index in workflow.stages) {
      if (workflow.stages[index].recipe_id) {
        workflow.stages[index].recipe = await this.getRecipe(workflow.stages[index].recipe_id)
      }
    }
    return workflow;
  }

  async getRecipes(collabSpace, searchFilters) {
    if (USE_TEST_DATA) {
      await fakeNetwork("testdata");
      const recipes = testDataRecipes.sort(byName);
      console.log(recipes);
      return recipes;
    }

    // the cache may already hold some recipes, fetched individually for workflows
    if (!this.allRecipesLoaded) {
      // a large page size, so that the versions of a recipe are not split across pages
      const params = { size: 1000, ...searchFilters };
      if (collabSpace) {
        params.space = collabSpace;
      }
      const url = baseUrl + "/recipes/?" + new URLSearchParams(params).toString();
      const config = this.get_request_config();
      console.log("Getting workflow recipes from " + url);
      //return axios.get(url, config)
      const response = await fetch(url, config);
      if (!response.ok) {
        // don't cache an error as if it were the list of recipes
        throw new Error(`Failed to fetch recipes: ${response.status}`);
      }
      const recipes = await response.json()
      for (const index in recipes) {
        this.cache.recipes[recipes[index].id] = recipes[index];
      }
      this.allRecipesLoaded = true;
    }
    const recipeArray = Object.values(this.cache.recipes);
    console.log(recipeArray);
    return recipeArray.sort(byName);
  }

  async getRecipeGroups() {
    // Group recipe versions by their parent WorkflowRecipe, newest version first
    const recipes = await this.getRecipes(null, {});
    const groups = {};
    for (const recipe of recipes) {
      const groupId = recipe.parent_id || recipe.id;
      if (!groups[groupId]) {
        groups[groupId] = { id: groupId, name: recipe.parent_name, versions: [] };
      }
      groups[groupId].versions.push(recipe);
    }
    const groupArray = Object.values(groups);
    for (const group of groupArray) {
      group.versions.sort(byVersionDescending);
      group.name = group.name || group.versions[0].name;
    }
    return groupArray.sort(byName);
  }

  async getRecipe(recipeId) {
    if (USE_TEST_DATA) {
      console.log("looking up" + recipeId);
      await fakeNetwork("testdata");
      for (const index in testDataRecipes) {
        const recipe = testDataRecipes[index];
        if (recipe.id === recipeId) {
          console.log(recipe);
          return recipe;
        }
      }
      return {};
    }

    if (!this.cache.recipes[recipeId] || isEmpty(this.cache.recipes[recipeId])) {
      let url = baseUrl + "/recipes/" + recipeId;
      const config = this.get_request_config();
      console.log("Getting workflow recipe from " + url);
      //return axios.get(url, config)
      let response;
      try {
        response = await fetch(url, config);
      } catch (e) {
        console.warn(`Failed to fetch recipe ${recipeId}:`, e);
        return null;
      }
      if (!response.ok) {
        console.warn(`Failed to fetch recipe ${recipeId}: ${response.status}`);
        return null;
      }
      this.cache.recipes[recipeId] = await response.json();
    }
    console.log(this.cache.recipes[recipeId]);
    return this.cache.recipes[recipeId];
  }

}

const datastore = new DataStore(baseUrl);
export { datastore };
