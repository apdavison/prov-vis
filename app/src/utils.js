function fullName(person) { // todo: add link if ORCID provided
    if (person) {
        return person.given_name + " " + person.family_name
    } else {
        return ""
    }
}

function getTimeStamp(stages) {
  if (!stages || stages.length === 0) return "";
  const timestamps = stages.map(stage => new Date(stage.start_time));
  return timestamps.sort()[0].toISOString();
}

function getRecipeName(recipe) {
    if (recipe) {
        return recipe.name;
    } else {
        return "";
    }
}

function getDevelopersString(developers) {
    let names = developers.map(person => fullName(person));
    return names.join(", ")
  }

// Recipes in the shared "computation" space are treated as public;
// those in a collab's space as private to that collab
function isPublic(recipe) {
    return recipe.project_id === "computation";
}

export { fullName, getTimeStamp, getRecipeName, getDevelopersString, isPublic }