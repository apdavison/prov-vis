const JITTER = 20;
const USE_TEST_DATA = false;
//const baseUrl = "https://prov-api.apps.ebrains.eu";
//const baseUrl = "http://127.0.0.1:8001";
const baseUrl = window.__env?.baseUrl ?? "https://prov-api.apps.dev-adacloud.ebrains.eu";

export {
    JITTER, USE_TEST_DATA, baseUrl
}